// お問い合わせフォームの各項目に入力できる最大の文字数（ブラウザとサーバーで共通）
export const CONTACT_MAX_LENGTH = {
  name: 100,
  email: 254,
  phone: 30,
  message: 5000,
} as const;
