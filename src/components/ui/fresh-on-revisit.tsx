"use client";

import * as React from "react";

const IGNORED_PROP_KEYS = new Set(["isSubmitting", "className", "children"]);

// Sertakan signature props data agar rute bersama (?id=A -> tambah / ?id=B)
// langsung remount meski <Activity> sudah memicu epoch saat masih tersembunyi.
function buildPropsSignature(props: Record<string, unknown>): string {
  const snapshot: Record<string, unknown> = {};
  for (const key of Object.keys(props).sort()) {
    if (IGNORED_PROP_KEYS.has(key)) continue;
    const value = props[key];
    if (typeof value === "function") continue;
    snapshot[key] = value;
  }
  try {
    return JSON.stringify(snapshot);
  } catch {
    return "";
  }
}

export function withFreshOnRevisit<P extends object>(
  Component: React.ComponentType<P>,
): React.ComponentType<P> {
  function FreshOnRevisit(props: P) {
    const [epoch, setEpoch] = React.useState(0);

    React.useEffect(() => {
      return () => setEpoch((n) => n + 1);
    }, []);

    const propsSignature = buildPropsSignature(
      props as Record<string, unknown>,
    );

    return <Component key={`${epoch}:${propsSignature}`} {...props} />;
  }

  FreshOnRevisit.displayName = `FreshOnRevisit(${
    Component.displayName ?? Component.name ?? "Component"
  })`;

  return FreshOnRevisit;
}
