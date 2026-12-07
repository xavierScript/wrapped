"use client";

import { useEffect } from "react";

interface TelegramWebAppLike {
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppLike;
    };
  }
}

/**
 * Lightweight Telegram Mini App viewport initializer.
 * When opened inside Telegram's native WebApp sheet, expands cleanly and aligns
 * Telegram's header/background chrome with Wrapped's Warm Paper canvas.
 */
export function TelegramMiniAppInit() {
  useEffect(() => {
    const init = () => {
      const tg = window.Telegram?.WebApp;
      if (!tg) return;
      tg.ready?.();
      tg.expand?.();
      tg.setHeaderColor?.("#F8F7F4");
      tg.setBackgroundColor?.("#F8F7F4");
      document.documentElement.dataset.telegramWebapp = "true";
    };

    init();
    const timer = setTimeout(init, 600);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
