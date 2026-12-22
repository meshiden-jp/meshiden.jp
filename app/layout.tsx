import type { Metadata } from "next";
import { client } from "@/lib/client";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import Header from "@/components/layouts/header";
import Footer from "@/components/layouts/footer";
import Script from "next/script";
import BreadcrumbWrapper from "@/components/layouts/breadcrumbwrapper";
import ConsoleArt from "@/components/console-art";
import ThemeProvider from "@/components/theme-provider";
import ThemeToaster from "@/components/theme-toaster";

// ✅ フォント設定（Noto Sans JP）
const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

// ✅ デフォルトOGP画像
const defaultOGP = "https://meshiden.jp/ogp-default.jpg";

// ✅ 構造化データ（JSON-LD）
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "飯田優斗",
  url: "https://meshiden.jp",
  jobTitle: "フロントエンドエンジニア / UIデザイナー",
  sameAs: [
    "https://x.com/meshiden_jp",
    "https://github.com/meshiden-dot-jp",
    "https://www.instagram.com/meshiden.jp/",
    "https://www.linkedin.com/in/%E5%84%AA%E6%96%97-%E9%A3%AF%E7%94%B0-05b7a8406/",
    "https://www.youtube.com/@meshiden-dot-jp",
    "https://qiita.com/meshiden-dot-jp",
    "https://zenn.dev/meshiden",
    "https://www.behance.net/meganenasi61c5",
    "https://www.figma.com/@meshiden_jp",
  ],
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "飯田優斗｜ポートフォリオサイト",
  url: "https://meshiden.jp",
};

// ✅ メタデータを動的に生成
export async function generateMetadata(
  { params }: { params: { id?: string } }
): Promise<Metadata> {
  const baseUrl = "https://meshiden.jp";
  let ogImage = defaultOGP;
  let title = "飯田優斗｜ポートフォリオサイト";
  let description = "飯田優斗のポートフォリオサイトです。過去に作成した作品や技術ブログ、最新のお知らせなどを掲載しています。また、経歴やスキルセットも紹介しています。飯田優斗の活動に興味がある方はぜひご覧ください。";
  let url = baseUrl;

  if (params?.id) {
    try {
      const isBlog = process.env.NEXT_PUBLIC_PAGE_TYPE === "blog";
      const isWork = process.env.NEXT_PUBLIC_PAGE_TYPE === "work";
      const endpoint = isBlog ? "tech-blog" : isWork ? "work" : null;

      if (endpoint) {
        const data = await client.get({ endpoint, contentId: params.id });
        title = data.title || title;
        description = data.description || description;
        ogImage = data.header_image?.url || ogImage;
        url = `${baseUrl}/${isBlog ? "blog" : "work"}/${params.id}`;
      }
    } catch (error) {
      console.error(`OGP取得エラー:`, error);
    }
  }

    return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

// ✅ ルートレイアウト
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://use.typekit.net/rvs7vvb.css" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"></link>
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"/>
        <meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)"/>
        <link rel="apple-touch-icon" sizes="180x180" href="/icon.png"></link>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className={`${notoSansJP.variable} antialiased flex min-h-screen flex-col`}>
        <ThemeProvider>
          <Header />
          <ThemeToaster />
          <div className="flex-grow overflow-hidden">{children}</div>
          <BreadcrumbWrapper />
          <Footer />
        </ThemeProvider>
        <ConsoleArt />

        {/* ✅ FontAwesome */}
        <Script src="https://kit.fontawesome.com/4e6b2556d7.js" strategy="afterInteractive" />

        {/* ✅ Google Analytics */}
        <Script src={`https://www.googletagmanager.com/gtag/js?id=G-Y05F7K44N3`} strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-Y05F7K44N3');
          `}
        </Script>
      </body>
    </html>
  );
}
