"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useTheme } from "next-themes";
import { toast } from "sonner"
import { useEffect } from "react";
import { Separator } from "@/components/ui/separator"
import Link from "next/link";
import { CONTACT_MAX_LENGTH } from "@/lib/contact";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const FAILED_MESSAGE = "送信できませんでした。時間をおいて再度お試しいただくか、メールでお問い合わせください。";

const ContactPage = () => {
  const turnstileRef = useRef<TurnstileInstance>(null);
  const { resolvedTheme } = useTheme();
  // テーマが決まってから Turnstile を描画する（途中でテーマが変わると描画し直しになるため）
  const [mounted, setMounted] = useState(false);
  // Turnstile はふだん高さ0で隠れている。表示されたときだけボタンとの間をあける
  const widgetRef = useRef<HTMLDivElement>(null);
  const [widgetShown, setWidgetShown] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // state は再描画まで変わらず連打をすり抜けるので、すぐ反映される ref で二重送信を止める
  const submittingRef = useRef(false);
  const setBusy = (busy: boolean) => {
    submittingRef.current = busy;
    setSubmitting(busy);
  };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const el = widgetRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidgetShown(entry.contentRect.height > 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setBusy(true);
    try {
      if (!TURNSTILE_SITE_KEY) {
        throw new Error("Turnstile のサイトキーが設定されていません");
      }
      const turnstile = turnstileRef.current;
      if (!turnstile) {
        throw new Error("Turnstile の準備ができていません");
      }
      // Cloudflare に操作を求められていて、まだ済んでいないときは、待たせずに案内する
      if (widgetShown && !turnstile.getResponse()) {
        toast.info("送信ボタンの上の確認を済ませてから、もう一度お試しください。うまくいかない場合は、メールでお問い合わせください。");
        return;
      }
      const token = await turnstile.getResponsePromise(10_000);

      // サーバーで Turnstile を確かめてから Google フォームに送る（送信先はブラウザに見せない）
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, email, phone, message }),
      });
      // トークンは1回しか使えないので、結果にかかわらず次の送信に備えて取り直す
      turnstile.reset();

      if (!res.ok) {
        const { error } = await res.json().catch(() => ({}));
        toast.error(error === "invalid_input" ? "入力内容を確認してください。" : FAILED_MESSAGE);
        return;
      }

      toast.success("送信が完了しました。");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (error) {
      // キーの不備や拡張機能によるブロックなどで Turnstile が動かないときは、再試行しても通らないのでメールを案内する
      console.error("Contact form error:", error);
      turnstileRef.current?.reset();
      toast.error(FAILED_MESSAGE);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sm:w-[70%] w-[90%] m-auto pb-32 ac">
      <h1 id="contact">お問い合わせ</h1>
      <p>お問い合わせは次の２つの方法からお選びいただけます。必要に応じてご利用ください。</p>
      <section>
        <h2 id="form">フォームでお問い合わせ</h2>
        <p className="pb-8">
          本ページおよびサイト運営者に関するお問い合わせは、以下のフォームにご記入ください。
          このフォームに入力された個人情報は、お問い合わせ内容の回答のみに使用されます。
        </p>
        <Separator />
        <p className="nes text-sm pt-4 pb-12">*必須の質問です。</p>

        {/* 読み込み途中で送られても入力内容が URL に載らないよう、POST にしておく */}
        <form
          id="contact-form"
          method="post"
          onSubmit={handleSubmit}
          className="c-form"
        >
          <div className="pb-4">
            <div className="pb-6">
              <label htmlFor="field-name">氏名・組織名
                <span className="nes">*</span>
              </label>
              <Input
                className="mt-2 h-[56px] rounded-[8px] border-[1px]"
                name="name"
                type="text"
                id="field-name"
                placeholder="山田太郎"
                autoComplete="name"
                maxLength={CONTACT_MAX_LENGTH.name}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="pb-6">
              <label htmlFor="field-email">メールアドレス
                <span className="nes">*</span>
              </label>
              <Input
                className="mt-2 h-[56px] rounded-[8px] border-[1px]"
                name="email"
                type="email"
                id="field-email"
                placeholder="info@example.com"
                autoComplete="email"
                maxLength={CONTACT_MAX_LENGTH.email}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="pb-6">
              <label htmlFor="field-tel">電話番号（任意）</label>
              <Input
                className="mt-2 h-[56px] rounded-[8px] border-[1px]"
                name="tel"
                type="tel"
                id="field-tel"
                placeholder="000-0000-0000"
                autoComplete="tel"
                maxLength={CONTACT_MAX_LENGTH.phone}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="pb-12">
              <label htmlFor="field-message">お問い合わせ内容
                <span className="nes">*</span>
              </label>
              <Textarea
                field-sizing-content="true"
                className="mt-2 h-[56px] rounded-[8px] border-[1px]"
                name="message"
                id="field-message"
                placeholder="お問い合わせ内容"
                maxLength={CONTACT_MAX_LENGTH.message}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            {mounted && TURNSTILE_SITE_KEY && (
              // ふだんは表示されず、Cloudflare が操作を求めたときだけボタンの上に現れる
              <div ref={widgetRef} className={`flex justify-center ${widgetShown ? "pb-6" : ""}`}>
                <Turnstile
                  ref={turnstileRef}
                  siteKey={TURNSTILE_SITE_KEY}
                  options={{
                    action: "contact",
                    appearance: "interaction-only",
                    language: "ja",
                    theme: resolvedTheme === "dark" ? "dark" : "light",
                  }}
                />
              </div>
            )}
            <div className="flex justify-center">
              <Button className="sm:w-[50%] w-full" type="submit" disabled={submitting}>
                {submitting ? "送信中…" : "送信する"}
              </Button>
            </div>
            <div className="grid justify-center leading-8">
              <small className="flex gap-[2px] pt-12 leading-6 before:content-['※']">
                <span>このフォームでパスワードを送信しないでください。</span>
              </small>
              <small className="flex gap-[2px] pt-2 leading-6 before:content-['※']"><span>このフォームはCloudflare Turnstileによって保護されており、 Cloudflareの
                <a className="b" href="https://www.cloudflare.com/turnstile-privacy-policy/">プライバシーポリシー</a>が適用されます。</span>
              </small>
              <small className="flex gap-[2px] pt-2 leading-6 before:content-['※']"><span>送信することで、 当サイトの
                <a className="b" href="/privacy">プライバシーポリシー</a>と
                <a className="b" href="/disclaimer">免責事項</a>に同意したことになります。</span>
              </small>
            </div>
          </div>
        </form>
      </section>
      <section>
        <h2 id="mail">メールでお問い合わせ</h2>
        <p>メールでのお問い合わせは次のアドレス宛にお願いいたします。</p>
        <small>※ [at]を@に変換してご利用ください</small>
        <address>contact[at]meshiden.jp</address>
      </section>
      {/* <section>
        <h2 id="mail2">【研究】メールでお問い合わせ</h2>
        <p>研究に関するメールでのお問い合わせは次のアドレス宛にお願いいたします。</p>
        <small>※ [at]を@に変換してご利用ください</small>
        <address>daman[at]rcl‑aoyama.jp</address>
      </section>
      <section>
        <h2 id="address">【研究】書簡などでお問い合わせ</h2>
        <p>研究に関するお手紙でのお問い合わせは次の住所宛にお願いいたします。返信は2-3週お時間を頂戴する場合があります。</p>
        <address>
          〒252-5258 神奈川県相模原市淵野辺5-10-1 青山学院大学  O棟502号室 飯田優斗 宛
        </address>
      </section> */}
      <h2>PGP公開鍵</h2>
      <p className="pb-12">
        データの送信について、必要に応じて以下の公開鍵をご利用ください。
      </p>
      <div className="flex justify-center">
        <Button asChild className=''>
          <Link className="sm:w-[50%] w-full" href="/飯田優斗_0x5FCD7250_public.asc" download>PGP鍵をダウンロード</Link>
        </Button>
      </div>
    </div>
  );
};

export default ContactPage;
