import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { CONTACT_MAX_LENGTH } from "@/lib/contact";
import { buildConfirmationMail, type ContactMailInput } from "@/lib/contact-mail";

export const runtime = "nodejs";

// お問い合わせを受け取り、Cloudflare Turnstile で確かめてから Google フォームに送る。
// 送信先の Google フォームはブラウザに見せない（ボットが直接送って確認を飛ばせないようにするため）。
// 送れたら、送信者に完了メールを送る（メールは付加機能なので、失敗しても問い合わせは成功として扱う）
const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSeXjov6LEg5wA6uvZRpzURut9OZFU0Q8ZGM9LXwl2zorSaXag/formResponse";

// Google フォームの各質問の ID
const ENTRY = {
  name: "entry.1130227589",
  email: "entry.213641340",
  phone: "entry.1399266169",
  message: "entry.1450192857",
} as const;

const MAX_BODY_BYTES = 100_000;
const DEFAULT_MAIL_FROM = "飯田優斗 <contact@meshiden.jp>";
// 宛先を複数書けないよう、区切りに使われる記号は受け付けない
const EMAIL_PATTERN = /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/;

// ブラウザ側のチェックは飛ばせるので、サーバーでも入力を確かめる
const parseInput = (body: Record<string, unknown>): ContactMailInput | null => {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  // メールの件名や宛先に入る項目は、改行を混ぜられないよう1行にする
  const oneLine = (value: unknown) => text(value).replace(/\s*[\r\n]+\s*/g, " ");
  const input: ContactMailInput = {
    name: oneLine(body.name),
    email: oneLine(body.email),
    phone: oneLine(body.phone),
    message: text(body.message).replace(/\r\n?/g, "\n"),
  };
  const tooLong = (Object.keys(CONTACT_MAX_LENGTH) as (keyof typeof CONTACT_MAX_LENGTH)[]).some(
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
    signal: AbortSignal.timeout(8_000),
  });
  const data = await res.json();
  if (!data.success) console.warn("Turnstile verification failed:", data["error-codes"]);
  return data.success === true;
};

const sendToGoogleForm = (input: ContactMailInput) =>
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
    signal: AbortSignal.timeout(10_000),
  });

const sendConfirmation = async (input: ContactMailInput) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port)) {
    throw new Error("SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS are not set correctly");
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    const { subject, text, html } = buildConfirmationMail(input);
    await transporter.sendMail({ from: MAIL_FROM || DEFAULT_MAIL_FROM, to: input.email, subject, text, html });
  } finally {
    transporter.close();
  }
};

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return fail("invalid_input", 413);
    }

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

    // 完了メールは付加機能。送れなくても問い合わせ自体は届いているので成功として返す
    try {
      await sendConfirmation(input);
    } catch (error) {
      console.error("Contact confirmation mail failed:", error);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error in contact API:", error);
    return fail("server_error", 500);
  }
}
