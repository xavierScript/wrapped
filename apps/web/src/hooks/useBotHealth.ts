"use client";

import useSWR from "swr";
import {
  FALLBACK_BOT_USERNAME,
  apiFetch,
  getTelegramDmUrl,
  getTelegramGroupUrl,
  type BotHealthResponse,
} from "@/lib/api";

export function useBotHealth() {
  const { data, isLoading } = useSWR<BotHealthResponse>(
    "/health",
    (path: string) => apiFetch<BotHealthResponse>(path),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  const botUsername = data?.botUsername || FALLBACK_BOT_USERNAME || null;
  const isOnline = data?.status === "ok";

  return {
    health: data ?? null,
    isLoading,
    isOnline,
    botUsername,
    telegramDmUrl: getTelegramDmUrl(botUsername),
    telegramGroupUrl: getTelegramGroupUrl(botUsername),
  };
}
