"use client";

import React, { useEffect, useRef } from "react";
import ScrollHint from "scroll-hint";
import "scroll-hint/css/scroll-hint.css";

const ScrollTable = ({ children, ...props }: React.ComponentPropsWithoutRef<"table">) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    // 開発時の二重実行でガイドが重複しないようにする
    if (!element || element.classList.contains("scroll-hint")) return;

    new ScrollHint(element, {
      suggestiveShadow: true,
      i18n: { scrollable: "スクロールできます" },
    });
    element.querySelector(".scroll-hint-icon-wrap")?.setAttribute("aria-hidden", "true");
  }, []);

  // ScrollHint が内側の div を影用の要素で包み直すため、外側の div は必要
  return (
    <div className="table-scroll">
      <div ref={scrollRef} className="overflow-x-auto">
        <table {...props}>{children}</table>
      </div>
    </div>
  );
};

export default ScrollTable;
