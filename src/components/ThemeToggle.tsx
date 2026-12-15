"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

const emptySubscribe = () => () => {};
const TRANSITION_CLEANUP_MS = 300;

interface ViewTransitionLike {
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const timerRef = useRef<number | null>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      document.documentElement.classList.remove("theme-transition", "theme-vt");
    };
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  function handleToggle() {
    const nextTheme = isDark ? "light" : "dark";
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const doc = document as DocumentWithViewTransition;
    if (typeof doc.startViewTransition === "function") {
      root.classList.add("theme-vt");
      const transition = doc.startViewTransition(() => {
        root.classList.toggle("dark", nextTheme === "dark");
        root.style.colorScheme = nextTheme;
        setTheme(nextTheme);
      });
      void transition.finished.finally(() => {
        root.classList.remove("theme-vt");
      });
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    root.classList.add("theme-transition");
    setTheme(nextTheme);
    timerRef.current = window.setTimeout(() => {
      root.classList.remove("theme-transition");
      timerRef.current = null;
    }, TRANSITION_CLEANUP_MS);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      aria-pressed={mounted ? isDark : undefined}
      title={isDark ? "Mode terang" : "Mode gelap"}
      className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border-default)] bg-[var(--color-tint-primary)] text-[var(--color-primary-strong)] transition-[background-color,color,border-color,transform] duration-200 hover:bg-[var(--color-tint-secondary)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] motion-reduce:transition-none"
    >
      {isDark ? (
        <Sun className="size-4.5 transition-transform duration-200" aria-hidden="true" />
      ) : (
        <Moon className="size-4.5 transition-transform duration-200" aria-hidden="true" />
      )}
    </button>
  );
}
