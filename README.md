# meshiden.jp

**meshiden.jp** は、フロントエンドエンジニア兼 UI デザイナーである飯田優斗のポートフォリオ兼情報発信サイトです。Next.js で構築されており、ブログ、プロフィール、実績、ニュース、問い合わせフォームなどのページを備えています。

## 使用技術

- フレームワーク: [Next.js](https://nextjs.org/)
- 言語: TypeScript / JavaScript
- スタイリング: Tailwind CSS
- CI/CD: AWS Amplify
- CMS: microCMS
- セキュリティ: Cloudflare Turnstile
- メール送信: Nodemailer（iCloud メールの SMTP）
- 画像配信: Cloudinary

## ディレクトリ構成

- `app/`: ルーティング定義と各ページのコンポーネント
- `components/`: ヘッダーやフッターなどの再利用 UI コンポーネント
- `lib/`: テーマ設定やユーティリティ関数
- `public/`: 静的ファイル（画像、OGPなど）
- `types/`: 型定義
- `.next/`: ビルド後の成果物（自動生成）

## ページ一覧
/：トップページ

/profile：プロフィール

/work, /work/[id]：制作実績一覧・IDごとの詳細ページ

/blog, /blog/[id]：技術ブログ一覧・記事詳細（?tag= でカテゴリ絞り込み）

/news：お知らせ

/contact：問い合わせ

/sns：SNSアカウント一覧

/privacy, /disclaimer, /ai, /accessibility, /pride：法的情報・ポリシー（`app/(pages)/(legal)/` 配下、URLに `/legal` は付かない）

## SEO / メタデータ

- 各ページの `<title>` / `description` / OGP・Twitterカード / canonical URL は、対応するルート内の `page.tsx`（サーバーコンポーネント）または `layout.tsx`（`"use client"` な page.tsx に対して）で個別に定義しています。ルート直下の `app/layout.tsx` はサイト全体のフォールバック（トップページ用）のみを担い、各ページはそれを上書きする形です。
- サイトマップは `next-sitemap`（`next-sitemap.config.js`）により `npm run build` の `postbuild` で自動生成され、`public/sitemap.xml` / `public/sitemap-0.xml` に出力されます。管理者権限限定の `/draft-b`, `/draft-w` は生成対象から除外し、`noindex` も設定しています。
- サイト全体の構造化データ（Person / WebSite の JSON-LD）は `app/layout.tsx` に定義しています。

## お問い合わせフォーム

- ブラウザは入力内容と Cloudflare Turnstile のトークンを `/api/contact` に送ります（`app/api/contact/route.ts`）。サーバーで入力とトークンを確かめてから Google フォームに送るため、Google フォームの URL はブラウザに出しません。
- Google フォームに届いたあと、送信者（フォームに入力されたメールアドレス）へ完了メールを送ります（本文は `lib/contact-mail.ts`）。完了メールは補助機能で、送れなくても問い合わせ自体は成功として扱います。
- 必要な環境変数（Amplify コンソールの環境変数に設定）:
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`（Turnstile のサイトキー。ビルド時にクライアントへ埋め込まれます）
  - `TURNSTILE_SECRET_KEY`（Turnstile のシークレットキー。必須）
  - `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`（完了メール用。iCloud の場合は `smtp.mail.me.com` / `587`、`SMTP_PASS` は Apple ID の App 用パスワード）
  - `MAIL_FROM`（任意。既定は `飯田優斗 <contact@meshiden.jp>`。iCloud のアカウントで送信を許可されたエイリアスであること）
- 開発中（`next dev`）は `.env.development.local` の Turnstile 公式テスト用キーが使われ、検証は必ず通ります。
- Amplify の Next.js（SSR）では、コンソールに設定した環境変数はビルド時にしか見えず、API ルートの実行時には渡りません。ビルド設定（`amplify.yml`）の build コマンドで `.env.production` に書き出す必要があります（例: `env | grep -e SMTP_ -e MAIL_FROM -e TURNSTILE_SECRET_KEY >> .env.production`）。

## コンタクト
サイト上のフォーム、または以下の連絡先よりお問い合わせください。
https://meshiden.jp/contact

## ライセンス
本リポジトリの内容は著作権によって保護されており、無断転載・複製を禁止します。再利用を希望する場合はお問い合わせください。