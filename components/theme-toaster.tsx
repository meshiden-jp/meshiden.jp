"use client";

import React from "react";
import { Toaster } from "sonner";
import { useTheme } from "next-themes";

// 通知の配色をサイトのテーマに合わせる
const ThemeToaster = () => {
  const { resolvedTheme } = useTheme();

  return <Toaster position="top-right" theme={resolvedTheme === "dark" ? "dark" : "light"} />;
};

export default ThemeToaster;
