#!/usr/bin/env node
// microCMSのブログ記事(tech-blog)と作品(work)本文から外部リンクを抽出し、
// YOURLS(s.meshiden.jp)で短縮URLを発行して lib/link-mapping.json に保存する同期スクリプト。
// Amplifyのビルド時(package.json の prebuild)に実行される想定。
//
// 環境変数(秘密情報はコードに書かない):
//   YOURLS_SIGNATURE         YOURLS管理画面 > Tools に表示される signature token。
//                            Amplify環境変数に設定する(NEXT_PUBLIC_ は付けないこと)。
//   NEXT_PUBLIC_SERVICE_DOMAIN / NEXT_PUBLIC_API_KEY
//                            既存のmicroCMS設定を流用(MICROCMS_SERVICE_DOMAIN /
//                            MICROCMS_API_KEY でも可)。読み取り権限で十分。
//   YOURLS_API_URL           既定: https://s.meshiden.jp/yourls-api.php
//
// 失敗時フォールバック: signature未設定・microCMS/YOURLSへの到達不可・APIエラー時は
// 警告を出して既存(無ければ空)のmappingを書き、exit 0 で終了する。ビルドは落とさない。
// その場合、記事内の外部リンクは元URLのまま表示される(計測だけ止まる)。
//
// 冪等性: mappingに既にあるURLは再発行しない。YOURLS側に既に同じURLの短縮がある
// 場合もAPIが既存の短縮URLを返すので二重登録にならない。
//
// 使い方:
//   node scripts/sync-links.mjs --dry-run   # 抽出だけして発行予定を表示(書き込みなし)
//   node scripts/sync-links.mjs             # 発行して lib/link-mapping.json を更新

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dryRun = process.argv.includes("--dry-run");

const serviceDomain =
  process.env.MICROCMS_SERVICE_DOMAIN || process.env.NEXT_PUBLIC_SERVICE_DOMAIN;
const apiKey = process.env.MICROCMS_API_KEY || process.env.NEXT_PUBLIC_API_KEY;
const yourlsApiUrl =
  process.env.YOURLS_API_URL || "https://s.meshiden.jp/yourls-api.php";
const signature = process.env.YOURLS_SIGNATURE;
const mappingPath =
  process.env.MAPPING_PATH ||
  join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "link-mapping.json");
const microcmsBase =
  process.env.MICROCMS_API_BASE ||
  (serviceDomain ? `https://${serviceDomain}.microcms.io/api/v1` : null);

// --- 外部リンク抽出(lib/rewrite-links.ts と同じ判定。NodeからTSを直接importできないため複製) ---
const INTERNAL_HOSTS = new Set([
  "meshiden.jp",
  "www.meshiden.jp",
  "s.meshiden.jp",
]);

function decodeHtmlEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function isExternalLink(href) {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return false;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (INTERNAL_HOSTS.has(url.hostname.toLowerCase())) return false;
  return true;
}

const HREF_RE = /(<a\b[^>]*?\bhref\s*=\s*)(["'])(.*?)\2/gi;

function extractExternalLinks(html) {
  const seen = new Set();
  const links = [];
  for (const m of String(html).matchAll(HREF_RE)) {
    const href = decodeHtmlEntities(m[3]);
    if (isExternalLink(href) && !seen.has(href)) {
      seen.add(href);
      links.push(href);
    }
  }
  return links;
}
// --- ここまで複製 ---

async function loadMapping() {
  try {
    return JSON.parse(await readFile(mappingPath, "utf8"));
  } catch {
    return {};
  }
}

async function writeMapping(mapping) {
  const sorted = Object.fromEntries(
    Object.entries(mapping).sort(([a], [b]) => a.localeCompare(b))
  );
  await writeFile(mappingPath, JSON.stringify(sorted, null, 2) + "\n");
  return sorted;
}

/** 同期を諦めて既存(無ければ空)のmappingを書き、正常終了する */
async function fallback(reason) {
  console.warn(`[sync-links] 同期をスキップ: ${reason}`);
  console.warn("[sync-links] 外部リンクは元URLのまま表示されます(ビルドは継続)");
  if (!dryRun) await writeMapping(await loadMapping());
  process.exit(0);
}

async function fetchAllArticles(endpoint) {
  const articles = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const url = `${microcmsBase}/${endpoint}?limit=${limit}&offset=${offset}&fields=id,title,body`;
    const res = await fetch(url, {
      headers: { "X-MICROCMS-API-KEY": apiKey },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`microCMS API ${res.status}`);
    const data = await res.json();
    articles.push(...(data.contents ?? []));
    if (articles.length >= (data.totalCount ?? articles.length)) break;
  }
  return articles;
}

async function shorten(url, title) {
  const body = new URLSearchParams({
    action: "shorturl",
    format: "json",
    signature,
    url,
    ...(title ? { title } : {}),
  });
  const res = await fetch(yourlsApiUrl, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(10000),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`YOURLS APIの応答がJSONではありません (${res.status})`);
  }
  const short = data.shorturl || data.url?.shorturl;
  if (!short) throw new Error(`YOURLS発行失敗 (${res.status})`);
  return short;
}

async function main() {
  if (!microcmsBase || !apiKey) {
    await fallback("microCMSの環境変数(NEXT_PUBLIC_SERVICE_DOMAIN / NEXT_PUBLIC_API_KEY)が未設定");
  }
  if (!dryRun && !signature) {
    await fallback("YOURLS_SIGNATURE が未設定(Amplify環境変数を確認)");
  }

  // ブログ(tech-blog)と作品(work)の両方を対象にする。
  // 片方の取得に失敗しても、もう片方だけで同期を続ける(巻き込まない)。
  const articles = [];
  let fetchedEndpoints = 0;
  for (const endpoint of ["tech-blog", "work"]) {
    try {
      const fetched = await fetchAllArticles(endpoint);
      articles.push(...fetched);
      fetchedEndpoints++;
      console.log(`[sync-links] ${endpoint} ${fetched.length} 件を取得`);
    } catch (e) {
      console.warn(
        `[sync-links] ${endpoint} の取得に失敗(スキップ): ${e.message}`
      );
    }
  }
  if (fetchedEndpoints === 0) {
    await fallback("microCMS記事取得に失敗(tech-blog / work とも)");
  }

  const mapping = await loadMapping();
  // URL -> 最初に見つかった記事タイトル(YOURLS側の表示名に使う)
  const found = new Map();
  for (const article of articles) {
    for (const link of extractExternalLinks(article.body ?? "")) {
      if (!found.has(link)) found.set(link, article.title ?? "");
    }
  }
  const pending = [...found.keys()].filter((u) => !mapping[u]);
  console.log(`[sync-links] 外部リンク ${found.size} 件(うち未登録 ${pending.length} 件)`);

  let issued = 0;
  let failed = 0;
  for (const url of pending) {
    if (dryRun) {
      console.log(`[dry-run] 発行予定: ${url}`);
      continue;
    }
    try {
      mapping[url] = await shorten(url, found.get(url));
      issued++;
      console.log(`[sync-links] 発行: ${url} -> ${mapping[url]}`);
    } catch (e) {
      // 1件の失敗で全体を止めない。そのリンクだけ元URLのまま表示される
      failed++;
      console.warn(`[sync-links] 発行失敗(スキップ): ${url}: ${e.message}`);
    }
  }

  if (dryRun) {
    console.log("[dry-run] link-mapping.json は変更していません");
  } else {
    const sorted = await writeMapping(mapping);
    console.log(
      `[sync-links] link-mapping.json を更新: 全 ${Object.keys(sorted).length} 件(新規発行 ${issued} 件、失敗 ${failed} 件)`
    );
  }
}

main().catch(async (e) => {
  // 想定外のエラーでもビルドは落とさない
  await fallback(`想定外のエラー: ${e.message}`);
});
