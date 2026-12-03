"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SsoRole } from "@/lib/sso";

export interface LiveSessionUser {
  sub: string;
  name: string;
  email: string;
  nip: string | null;
  role: SsoRole;
  dosen_id: number | null;
}

export interface LiveSessionState {
  loaded: boolean;
  user: LiveSessionUser | null;
  expiresAtMs: number | null;
}

const SERVER_SNAPSHOT: LiveSessionState = {
  loaded: false,
  user: null,
  expiresAtMs: null,
};

let currentState: LiveSessionState = SERVER_SNAPSHOT;
let inFlightFetch: Promise<void> | null = null;
let expiryTimer: ReturnType<typeof setTimeout> | null = null;
let listenersAttached = false;
const subscribers = new Set<() => void>();

function notify() {
  for (const listener of subscribers) {
    listener();
  }
}

function clearExpiryTimer() {
  if (expiryTimer !== null) {
    clearTimeout(expiryTimer);
    expiryTimer = null;
  }
}

function scheduleExpiryCheck(expiresAtMs: number | null) {
  clearExpiryTimer();
  if (expiresAtMs === null || typeof window === "undefined") return;

  // Cek ulang ke /api/me tepat setelah access token lokal kedaluwarsa:
  // - Bila sso_refresh masih aktif (SSO production), proxy.ts otomatis memperbarui app_session.
  // - Bila sesi benar-benar habis (atau dev-login habis), /api/me membalas 401 dan UI langsung menyesuaikan.
  const delayMs = Math.min(
    Math.max(1_000, expiresAtMs - Date.now() + 1_000),
    2_147_483_647,
  );
  expiryTimer = setTimeout(() => {
    void refreshLiveSession();
  }, delayMs);
}

export function refreshLiveSession(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (inFlightFetch) return inFlightFetch;

  inFlightFetch = (async () => {
    try {
      const response = await fetch("/api/me", {
        method: "GET",
        cache: "no-store",
        credentials: "include",
      });

      if (!response.ok) {
        scheduleExpiryCheck(null);
        currentState = { loaded: true, user: null, expiresAtMs: null };
        notify();
        return;
      }

      const data = (await response.json()) as {
        authenticated?: boolean;
        user?: LiveSessionUser;
        session_expires_at?: string | null;
      };

      if (data.authenticated && data.user) {
        const parsedExp = data.session_expires_at
          ? Date.parse(data.session_expires_at)
          : Number.NaN;
        const expiresAtMs = Number.isFinite(parsedExp) ? parsedExp : null;
        scheduleExpiryCheck(expiresAtMs);
        currentState = {
          loaded: true,
          user: data.user,
          expiresAtMs,
        };
      } else {
        scheduleExpiryCheck(null);
        currentState = { loaded: true, user: null, expiresAtMs: null };
      }
      notify();
    } catch (error) {
      console.error("Gagal memeriksa sesi aktif:", error);
      if (!currentState.loaded) {
        currentState = { loaded: true, user: null, expiresAtMs: null };
        notify();
      }
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}

function attachGlobalListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  const onFocus = () => {
    void refreshLiveSession();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      void refreshLiveSession();
    }
  };
  const onSessionUpdated = () => {
    void refreshLiveSession();
  };

  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("app:session-updated", onSessionUpdated);
}

function subscribe(listener: () => void): () => void {
  subscribers.add(listener);
  attachGlobalListeners();
  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0) {
      clearExpiryTimer();
    }
  };
}

function getSnapshot(): LiveSessionState {
  return currentState;
}

function getServerSnapshot(): LiveSessionState {
  return SERVER_SNAPSHOT;
}

export function useLiveSession(pathname: string): LiveSessionState {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (pathname === "/login" || pathname.startsWith("/login/")) {
      return;
    }
    void refreshLiveSession();
  }, [pathname]);

  return state;
}
