"use client";

import * as React from "react";

/**
 * Next.js menyimpan halaman yang pernah dikunjungi dalam keadaan tersembunyi
 * (<Activity>), sehingga state komponen ikut terbawa saat halaman dibuka lagi.
 * Pada formulir, ini membuat isian lama muncul lagi walau datanya sudah tersimpan.
 *
 * HOC ini memasang ulang (remount) komponen setiap kali halamannya disembunyikan,
 * sehingga saat dibuka kembali formulir selalu mulai dari kondisi awal.
 */
export function withFreshOnRevisit<P extends object>(
  Component: React.ComponentType<P>,
): React.ComponentType<P> {
  function FreshOnRevisit(props: P) {
    const [epoch, setEpoch] = React.useState(0);

    React.useEffect(() => {
      return () => setEpoch((n) => n + 1);
    }, []);

    return <Component key={epoch} {...props} />;
  }

  FreshOnRevisit.displayName = `FreshOnRevisit(${
    Component.displayName ?? Component.name ?? "Component"
  })`;

  return FreshOnRevisit;
}
