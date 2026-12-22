import { NextResponse } from "next/server";
import { CONTACT_MAX_LENGTH } from "@/lib/contact";

// お問い合わせを受け取り、Cloudflare Turnstile で確かめてから Google フォームに送る。
// 送信先の Google フォームはブラウザに見せない（ボットが直接送って確認を飛ばせないようにするため）
const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSeXjov6LEg5wA6uvZRpzURut9OZFU0Q8ZGM9LXwl2zorSaXag/formResponse";

// Google フォームの各質問の ID
const ENTRY = {
  name: "entry.1130227589",
  email: "entry.213641340",
  phone: "entry.1399266169",
  message: "entry.1450192857",
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ContactInput = Record<keyof typeof ENTRY, string>;

// ブラウザ側のチェックは飛ばせるので、サーバーでも入力を確かめる
const parseInput = (body: Record<string, unknown>): ContactInput | null => {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const input: ContactInput = {
    name: text(body.name),
    email: text(body.email),
    phone: text(body.phone),
    message: text(body.message),
  };
  const tooLong = (Object.keys(input) as (keyof ContactInput)[]).some(
    (key) => input[key].length > CONTACT_MAX_LENGTH[key],
  );
  if (tooLong || !input.name || !input.message || !EMAIL_PATTERN.test(input.email)) return null;
  return input;
};

// https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
const verifyTurnstile = async (token: string, secret: string) => {
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!data.success) console.warn("Turnstile verification failed:", data["error-codes"]);
  return data.success === true;
};

const sendToGoogleForm = (input: ContactInput) =>
  fetch(GOOGLE_FORM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      [ENTRY.name]: input.name,
      [ENTRY.email]: input.email,
      [ENTRY.phone]: input.phone,
      [ENTRY.message]: input.message,
      // Google フォーム自身の送信に合わせる
      fvv: "1",
      pageHistory: "0",
    }),
    cache: "no-store",
    // ログインを求められたときなどの転送を、成功と取り違えないよう追いかけない
    redirect: "manual",
  });

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail("invalid_input", 400);

    const input = parseInput(body);
    if (!input) return fail("invalid_input", 400);

    // トークンは最大 2048 文字
    const { token } = body;
    if (typeof token !== "string" || !token || token.length > 2048) {
      return fail("verification_failed", 400);
    }

    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) {
      console.error("TURNSTILE_SECRET_KEY が設定されていません");
      return fail("server_error", 500);
    }
    if (!(await verifyTurnstile(token, secret))) return fail("verification_failed", 400);

    // Google フォームは、必須の項目が欠けているなど受け付けなかったときは 400 を返す
    const res = await sendToGoogleForm(input);
    if (!res.ok) {
      console.error("Google フォームへの送信に失敗しました:", res.status);
      return fail("send_failed", 502);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error in contact API:", error);
    return fail("server_error", 500);
  }
}
