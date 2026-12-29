// ブログ記事本文HTML中の外部リンクを s.meshiden.jp (YOURLS) 経由に書き換えるためのユーティリティ。
// 対応表 (lib/link-mapping.json) はビルド時に scripts/sync-links.mjs が生成する。
// mapping に無いURL・内部リンク・アンカー・mailto等はそのまま残るので、
// 同期に失敗しても記事表示は壊れない。

const INTERNAL_HOSTS = new Set([
  "meshiden.jp",
  "www.meshiden.jp",
  "s.meshiden.jp", // 短縮ドメイン自身は二重に短縮しない
]);

/** HTML属性値に入っている &amp; などを戻す(最小限) */
export function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * 短縮対象の外部リンクかどうか。
 * 除外: 相対パス・アンカー(#)・mailto:/tel:等の非http(s)・内部ドメイン・s.meshiden.jp
 */
export function isExternalLink(href: string): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return false;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false; // 相対パスなど
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (INTERNAL_HOSTS.has(url.hostname.toLowerCase())) return false;
  return true;
}

const HREF_RE = /(<a\b[^>]*?\bhref\s*=\s*)(["'])(.*?)\2/gi;

/** 本文HTMLから外部リンクURLの一覧(重複なし、出現順)を抽出する */
export function extractExternalLinks(html: string): string[] {
  const seen = new Set<string>();
  const links: string[] = [];
  // tsconfig に target 指定が無く既定 (ES5 相当) のため、matchAll の
  // イテレータを for-of すると downlevelIteration エラーになる。exec ループで回す。
  const re = new RegExp(HREF_RE.source, HREF_RE.flags);
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(html))) !== null) {
    const href = decodeHtmlEntities(m[3]);
    if (isExternalLink(href) && !seen.has(href)) {
      seen.add(href);
      links.push(href);
    }
  }
  return links;
}

/**
 * 本文HTML中の外部リンクhrefを mapping(元URL -> 短縮URL) で置換する。
 */
export function rewriteExternalLinks(
  html: string,
  mapping: Record<string, string>
): string {
  return String(html).replace(
    HREF_RE,
    (whole, prefix: string, quote: string, rawHref: string) => {
      const href = decodeHtmlEntities(rawHref);
      const short = mapping[href];
      if (!short || !isExternalLink(href)) return whole;
      return `${prefix}${quote}${short}${quote}`;
    }
  );
}

/**
 * 中身の無いアンカー(microCMS埋め込みカード等)に表示テキストを入れる。
 * 例: <a href="https://github.com/meshiden-jp/marp"></a>
 *   -> <a href="https://github.com/meshiden-jp/marp">github.com/meshiden-jp/marp</a>
 * テキストのあるアンカー・相対リンクは触らない。
 */
export function fillEmptyAnchors(html: string): string {
  return String(html).replace(
    /(<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\2[^>]*>)(\s*)(<\/a>)/gi,
    (whole, open: string, _q: string, href: string, _ws: string, close: string) => {
      let label: string;
      try {
        const u = new URL(decodeHtmlEntities(href));
        if (u.protocol !== "http:" && u.protocol !== "https:") return whole;
        label = u.hostname + (u.pathname === "/" ? "" : u.pathname);
      } catch {
        return whole;
      }
      const esc = label.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `${open}${esc}${close}`;
    }
  );
}
