import remarkGfm from 'remark-gfm'
import createMDX from '@next/mdx'
import rehypePrettyCode from "rehype-pretty-code";
 
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configure `pageExtensions` to include markdown and MDX files
  pageExtensions: ['js', 'jsx', 'md', 'mdx', 'ts', 'tsx'],
  transpilePackages: [
    'algoliasearch',
    '@algolia/client-common',
    '@algolia/client-search',
    '@algolia/client-analytics',
    '@algolia/client-insights',
    '@algolia/requester-browser-xhr',
    '@algolia/requester-fetch',
    '@algolia/requester-node-http',
  ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.jp",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "nextjs.org",
      },
      {
        protocol: "https",
        hostname: "example.com",
      },
      {
        protocol: "https",
        hostname: "use.typekit.net",
      },
    ],
    domains: [
      "images.microcms-assets.io",
      "res.cloudinary.com",
      "placehold.jp",
      "nextjs.org",
      "example.com",
      "use.typekit.net"
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            // 同じ名前のヘッダーを2つ書くと後ろが前を上書きするので、CSP は必ずこの1つにまとめる
            key: "Content-Security-Policy",
            value: cspHeader,
          },
        ],
      },
    ];
  },
}
 
const withMDX = createMDX({
  // Add markdown plugins here, as desired
  options: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypePrettyCode],
  },
})
 
// Merge MDX config with Next.js config
export default withMDX(nextConfig)

// 開発中は http（IP アドレス経由の実機確認など）で開くため、https への自動書き換えを外す
const isDev = process.env.NODE_ENV === "development";

// Google アナリティクス（Google シグナル含む）が通信・画像読み込みに使うドメイン
// https://developers.google.com/tag-platform/security/guides/csp
const googleAnalytics = [
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://*.googletagmanager.com",
  "https://*.g.doubleclick.net",
  "https://*.google.com",
  "https://*.google.co.jp",
];

const cspDirectives = {
  "default-src": ["'self'"],
  // 'unsafe-eval' は Unity（WebAssembly）と開発サーバーに必要
  "script-src": [
    "'self'", "'unsafe-eval'", "'unsafe-inline'",
    "https://use.fontawesome.com", "https://kit.fontawesome.com", "https://ka-f.fontawesome.com",
    "https://www.googletagmanager.com",
    "https://challenges.cloudflare.com", // お問い合わせフォームの Cloudflare Turnstile
    "https://static.cloudflareinsights.com", // Cloudflare Web Analytics（Cloudflare が自動で差し込む）
  ],
  "style-src": [
    "'self'", "'unsafe-inline'",
    "https://cdnjs.cloudflare.com", "https://use.fontawesome.com", "https://ka-f.fontawesome.com",
    "https://use.typekit.net", "https://p.typekit.net",
  ],
  "font-src": [
    "'self'", "data:",
    "https://cdnjs.cloudflare.com", "https://use.fontawesome.com", "https://ka-f.fontawesome.com",
    "https://use.typekit.net", "https://p.typekit.net",
  ],
  "img-src": [
    "'self'", "data:",
    "https://images.microcms-assets.io", "https://res.cloudinary.com",
    "https://placehold.jp", "https://nextjs.org", "https://example.com", "https://use.typekit.net",
    ...googleAnalytics,
  ],
  "connect-src": [
    "'self'",
    "https://*.microcms.io", // お知らせ・一覧などをブラウザから取得している
    "https://*.algolia.net", "https://*.algolianet.com", // サイト内検索
    "https://ka-f.fontawesome.com", "https://use.typekit.net",
    "https://cloudflareinsights.com", // Cloudflare Web Analytics
    ...googleAnalytics,
  ],
  "frame-src": [
    "'self'", // トップの Unity
    "https://docs.google.com", // Google スライドの埋め込み
    "https://challenges.cloudflare.com", // お問い合わせフォームの Cloudflare Turnstile
    // microCMS の「埋め込み」で使うサービス。ここにないサービスは埋め込んでも表示されない
    "https://www.youtube.com", "https://www.youtube-nocookie.com",
    "https://speakerdeck.com", "https://www.docswell.com",
  ],
  "manifest-src": ["'self'"],
  "object-src": ["'none'"],
  // 自サイト内（トップの Unity）からの埋め込みは許可する
  "frame-ancestors": ["'self'"],
  ...(isDev ? {} : { "upgrade-insecure-requests": [] }),
};

const cspHeader = Object.entries(cspDirectives)
  .map(([name, sources]) => [name, ...sources].join(" "))
  .join("; ");
