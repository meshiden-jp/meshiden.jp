"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";

const options = [
  { value: "system", label: "OSに合わせる", icon: "fa-circle-half-stroke" },
  { value: "light", label: "ライト", icon: "fa-sun" },
  { value: "dark", label: "ダーク", icon: "fa-moon" },
] as const;

const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 設定はブラウザでしか分からないので、表示はマウント後に確定させる
  useEffect(() => setMounted(true), []);

  const current = options.find((option) => option.value === (mounted ? theme : "system")) ?? options[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={`テーマ：${current.label}`}
        className="p-2 hover:opacity-60 transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
      >
        <i className={`fa-solid ${current.icon} text-sm w-4`} aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-[100] min-w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg dark:bg-background"
        >
          <DropdownMenu.RadioGroup value={current.value} onValueChange={setTheme}>
            {options.map((option) => (
              <DropdownMenu.RadioItem
                key={option.value}
                value={option.value}
                className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm font-bold outline-none data-[highlighted]:bg-muted"
              >
                <i className={`fa-solid ${option.icon} w-4 text-center`} aria-hidden="true" />
                <span className="flex-1">{option.label}</span>
                <DropdownMenu.ItemIndicator>
                  <Check className="h-4 w-4" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default ThemeToggle;
