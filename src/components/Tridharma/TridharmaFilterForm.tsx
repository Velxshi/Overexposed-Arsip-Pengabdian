"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ListFilter,
  Loader2,
  RotateCcw,
  Search,
} from "lucide-react";

export interface TridharmaSelectOption {
  value: string;
  label: string;
}

export interface TridharmaSelectFilterItem {
  name: string;
  label: string;
  allLabel: string;
  defaultValue: string;
  options: TridharmaSelectOption[];
}

function isPlainLeftClick(e: React.MouseEvent) {
  return (
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey &&
    !e.defaultPrevented
  );
}

export function TridharmaFilterForm({
  basePath,
  searchPlaceholder,
  searchAriaLabel,
  searchDefaultValue,
  hiddenInputs,
  selectFilters,
  resetHref,
  syncSlot,
}: {
  basePath: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  searchDefaultValue: string;
  hiddenInputs?: Record<string, string | number | undefined>;
  selectFilters: TridharmaSelectFilterItem[];
  resetHref: string;
  syncSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const formKey = JSON.stringify({
    q: searchDefaultValue,
    h: hiddenInputs ?? {},
    s: selectFilters.map((f) => [f.name, f.defaultValue]),
  });

  function navigate(href: string) {
    startTransition(() => {
      router.push(href);
    });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();

    for (const [k, v] of fd.entries()) {
      const text = String(v).trim();
      if (text) params.set(k, text);
    }

    const qs = params.toString();
    navigate(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <form
      key={formKey}
      onSubmit={onSubmit}
      aria-busy={pending}
      className="flex w-full min-w-0 flex-wrap items-start gap-2.5 sm:gap-3"
    >
      {hiddenInputs &&
        Object.entries(hiddenInputs).map(([k, v]) =>
          v !== undefined ? (
            <input key={k} type="hidden" name={k} value={String(v)} />
          ) : null,
        )}

      <label className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-3.5 pr-3 focus-within:ring-2 focus-within:ring-[var(--color-primary-strong)] sm:min-w-[220px] sm:flex-1">
        <Search
          className="pointer-events-none size-[15px] shrink-0 text-[var(--color-text-secondary)]"
          aria-hidden="true"
        />
        <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[var(--color-text-secondary)]">
          Cari:
        </span>
        <input
          type="search"
          name="q"
          defaultValue={searchDefaultValue}
          placeholder={searchPlaceholder}
          aria-label={searchAriaLabel}
          className="min-w-0 flex-1 self-stretch bg-transparent text-sm text-[var(--color-text-ink)] outline-none placeholder:text-[var(--color-text-muted)]"
        />
      </label>

      {selectFilters.map((f) => (
        <label
          key={f.name}
          className="relative flex min-h-11 w-full min-w-0 max-w-full items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] pl-3 pr-8 text-sm focus-within:ring-2 focus-within:ring-[var(--color-primary-strong)] sm:w-auto sm:max-w-[240px]"
        >
          <ListFilter
            className="size-3.5 shrink-0 text-[var(--color-text-secondary)]"
            aria-hidden="true"
          />
          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-[var(--color-text-secondary)]">
            {f.label}
          </span>
          <select
            name={f.name}
            defaultValue={f.defaultValue}
            aria-label={f.label}
            className="min-w-0 flex-1 cursor-pointer appearance-none self-stretch truncate bg-transparent text-sm font-semibold text-[var(--color-text-ink)] outline-none"
          >
            <option value="">{f.allLabel}</option>
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 size-[10px] -translate-y-1/2 text-[var(--color-text-secondary)]"
            aria-hidden="true"
          />
        </label>
      ))}

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-4 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:opacity-80 sm:flex-none"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="size-3.5" aria-hidden="true" />
          )}
          {pending ? "Memuat..." : "Cari"}
        </button>

        <Link
          href={resetHref}
          onClick={(e) => {
            if (!isPlainLeftClick(e)) return;
            e.preventDefault();
            navigate(resetHref);
          }}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-tint-primary)] px-3.5 text-xs font-semibold tracking-[0.24px] text-[var(--color-text-secondary)] hover:bg-[var(--color-tint-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-strong)] sm:flex-none"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reset
        </Link>
      </div>

      {syncSlot}
    </form>
  );
}
