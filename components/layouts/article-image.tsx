import React from "react";

// microCMS本文中の画像。altが未設定の場合は装飾画像として扱い、
// スクリーンリーダーがファイル名等を読み上げないようにする。
export default function ArticleImage(
  props: React.ImgHTMLAttributes<HTMLImageElement>
) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={props.alt ?? ""} />;
}
