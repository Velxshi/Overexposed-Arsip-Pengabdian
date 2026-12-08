import type { LocalSessionPayload, SsoRole } from "@/lib/sso";

export type AppRole = SsoRole;

export type RouteAccessDecision = { allowed: true; role: AppRole } | { allowed: false; reason: "unauthenticated" | "forbidden"; role: AppRole };

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const WRITE_PAGE_SEGMENTS = new Set(["tambah", "new", "create", "edit", "ubah", "hapus", "kelola"]);

export function normalizeRole(role: string | null | undefined): AppRole {
  switch (role) {
    case "Dosen":
    case "Kaprodi":
    case "Staff_Kaprodi":
    case "Admin":
    case "Mahasiswa":
    case "Umum":
      return role;
    default:
      return "Umum";
  }
}

export function isStaffKaprodiRole(role: AppRole): boolean {
  return role === "Staff_Kaprodi" || role === "Admin";
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function hasPathSegment(pathname: string, segmentSet: Set<string>): boolean {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  return segments.some((seg) => segmentSet.has(seg));
}

function isValidasiOrAccPath(pathname: string): boolean {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  return segments.includes("validasi") || segments.includes("acc") || segments.includes("approve");
}

function isKategoriPath(pathname: string): boolean {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  return segments.includes("kategori");
}

function isLogAktivitasPath(pathname: string): boolean {
  return (
    matchesPrefix(pathname, "/api/log-aktivitas") ||
    matchesPrefix(pathname, "/log") ||
    matchesPrefix(pathname, "/arsip/log") ||
    matchesPrefix(pathname, "/arsip/log-aktivitas")
  );
}

/**
 * Evaluasi RBAC di tingkat route + HTTP method (dipakai oleh src/proxy.ts).
 * Catatan: kepemilikan baris data (ubah dan hapus hanya data milik sendiri) tetap
 * wajib dicek di Server Component / Route Handler via getTridharmaPermissions().
 */
export function evaluateRouteRbac(pathname: string, method: string, session: LocalSessionPayload | null): RouteAccessDecision {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";
  const upperMethod = method.toUpperCase();
  const isRead = READ_METHODS.has(upperMethod);
  const isAcc = isValidasiOrAccPath(pathname);
  const isWriteIntent = !isRead || hasPathSegment(pathname, WRITE_PAGE_SEGMENTS);

  // 1a. Modul 7 bagian pengajaran (PRD 5.4): memakai aturan hak akses tersendiri.
  // Mahasiswa & Umum tidak punya akses sama sekali (401 bila belum login, 403 bila sudah login).
  // Matkul: Dosen lihat, Kaprodi & Staff Kaprodi CRUD.
  // Kelas & Berkas Pengajaran: Dosen & Kaprodi CRUD milik sendiri, Staff Kaprodi lihat saja.
  const isPengajaran =
    matchesPrefix(pathname, "/api/tridarma/pengajaran") ||
    matchesPrefix(pathname, "/api/tridharma/pengajaran") ||
    matchesPrefix(pathname, "/tridharma/pengajaran");

  if (isPengajaran) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Mahasiswa" || role === "Umum") {
      return { allowed: false, reason: "forbidden", role };
    }

    const isMatkulPath =
      matchesPrefix(pathname, "/api/tridarma/pengajaran/matkul") ||
      matchesPrefix(pathname, "/api/tridharma/pengajaran/matkul");

    if (isWriteIntent) {
      if (isMatkulPath) {
        if (role === "Kaprodi" || isStaffKaprodiRole(role)) {
          return { allowed: true, role };
        }
        return { allowed: false, reason: "forbidden", role };
      }

      if (role === "Dosen" || role === "Kaprodi") {
        return { allowed: true, role };
      }
      return { allowed: false, reason: "forbidden", role };
    }

    return { allowed: true, role };
  }

  // Halaman daftar dosen untuk sinkron (PRD 8.2): hanya Kaprodi (lihat) dan Staff Kaprodi. Harus dicek sebelum
  // aturan /tridharma di bawah, yang membuka halaman baca untuk semua peran.
  if (matchesPrefix(pathname, "/tridharma/dosen")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Kaprodi" || isStaffKaprodiRole(role)) {
      return { allowed: true, role };
    }
    return { allowed: false, reason: "forbidden", role };
  }

  // Rekap & pengkategorian DTPS: lihat oleh Dosen, Kaprodi, dan Staff Kaprodi; tulis oleh Kaprodi dan Staff Kaprodi.
  // Mahasiswa & Umum ditolak.
  const isDtps =
    matchesPrefix(pathname, "/api/tridarma/dtps") ||
    matchesPrefix(pathname, "/api/tridharma/dtps") ||
    matchesPrefix(pathname, "/tridharma/dtps");

  if (isDtps) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Mahasiswa" || role === "Umum") {
      return { allowed: false, reason: "forbidden", role };
    }
    if (isWriteIntent) {
      if (role === "Kaprodi" || isStaffKaprodiRole(role)) {
        return { allowed: true, role };
      }
      return { allowed: false, reason: "forbidden", role };
    }
    return { allowed: true, role };
  }

  // 1b. Modul 7: halaman /tridharma dan API /api/tridarma (PRD 5.6, 5.9). Tidak ada ACC/validasi di modul 7.
  const isTridharma =
    matchesPrefix(pathname, "/tridharma") || matchesPrefix(pathname, "/api/tridharma") || matchesPrefix(pathname, "/api/tridarma");

  if (isTridharma) {
    if (isWriteIntent) {
      if (!isAuthenticated) {
        return { allowed: false, reason: "unauthenticated", role };
      }
      if (canWriteTridharma(role)) {
        return { allowed: true, role };
      }
      return { allowed: false, reason: "forbidden", role };
    }

    // View (/tridharma GET) terbuka untuk semua peran termasuk Mahasiswa & Umum
    return { allowed: true, role };
  }

  // 2. Endpoint sinkronisasi & profil dosen (PRD 5.1 & 8.1)
  if (matchesPrefix(pathname, "/api/staff-kaprodi")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (!isStaffKaprodiRole(role)) {
      return { allowed: false, reason: "forbidden", role };
    }
    return { allowed: true, role };
  }

  // Ping warm-up ke layanan crawler (PRD 8.2): hanya peran yang punya hak sinkron, supaya Umum dan
  // Mahasiswa tidak bisa membangunkan layanan Render.
  if (matchesPrefix(pathname, "/api/crawler")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Dosen" || role === "Kaprodi" || isStaffKaprodiRole(role)) {
      return { allowed: true, role };
    }
    return { allowed: false, reason: "forbidden", role };
  }

  if (matchesPrefix(pathname, "/api/dosen")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Dosen" || role === "Kaprodi" || isStaffKaprodiRole(role)) {
      return { allowed: true, role };
    }
    return { allowed: false, reason: "forbidden", role };
  }

  // Halaman Profil Saya (PRD 6.5): wajib login, terbuka untuk semua peran yang sudah login.
  if (matchesPrefix(pathname, "/profil")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    return { allowed: true, role };
  }

  // Profil Saya (PRD 6.5): semua peran yang sudah login boleh melihat. Mengisi sinta_id (PRD 5.1) hanya peran dosen.
  if (matchesPrefix(pathname, "/api/profil")) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (!isRead && role !== "Dosen" && role !== "Kaprodi" && !isStaffKaprodiRole(role)) {
      return { allowed: false, reason: "forbidden", role };
    }
    return { allowed: true, role };
  }

  // 3. Log aktivitas (PRD 6.1 & 6.4): hanya Staff Kaprodi dan Kaprodi (baca saja)
  if (isLogAktivitasPath(pathname)) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (!isRead) {
      return { allowed: false, reason: "forbidden", role };
    }
    if (isStaffKaprodiRole(role) || role === "Kaprodi") {
      return { allowed: true, role };
    }
    return { allowed: false, reason: "forbidden", role };
  }

  // 4. Modul 4: /arsip, /api/arsip, & /api/dashboard (PRD 6.1)
  const isArsip = matchesPrefix(pathname, "/arsip") || matchesPrefix(pathname, "/api/arsip") || matchesPrefix(pathname, "/api/dashboard");

  if (isArsip) {
    if (!isAuthenticated) {
      return { allowed: false, reason: "unauthenticated", role };
    }
    if (role === "Mahasiswa" || role === "Umum") {
      return { allowed: false, reason: "forbidden", role };
    }

    // Halaman & API Validasi Arsip: khusus Kaprodi (PRD 6.1 & 6.3)
    if (isAcc) {
      if (role !== "Kaprodi") {
        return { allowed: false, reason: "forbidden", role };
      }
      return { allowed: true, role };
    }

    // Kategori Arsip: Staff Kaprodi CRUD, Kaprodi baca, Dosen ditolak (PRD 6.1)
    if (isKategoriPath(pathname)) {
      if (role === "Dosen") {
        return { allowed: false, reason: "forbidden", role };
      }
      if (isWriteIntent && !isStaffKaprodiRole(role)) {
        return { allowed: false, reason: "forbidden", role };
      }
      return { allowed: true, role };
    }

    // Tulis (tambah, ubah, hapus arsip): hanya Staff Kaprodi / Admin (PRD 6.1)
    if (isWriteIntent) {
      if (!isStaffKaprodiRole(role)) {
        return { allowed: false, reason: "forbidden", role };
      }
      return { allowed: true, role };
    }

    // Daftar Arsip & Dashboard (GET): Staff Kaprodi, Kaprodi, Dosen
    return { allowed: true, role };
  }

  return { allowed: true, role };
}

// Peran yang boleh menambah, mengubah, dan menghapus data tridarma milik sendiri (PRD 5.6).
// Pengecualian bagian pengajaran (PRD 5.4) dicek di handler pengajaran.
function canWriteTridharma(role: AppRole): boolean {
  return role === "Dosen" || role === "Kaprodi" || isStaffKaprodiRole(role);
}

/**
 * Helper izin modul Tridarma.
 * `canManageOwn`: izin peran untuk mengubah dan menghapus data milik sendiri, tanpa melihat satu baris tertentu.
 * `canUpdate`/`canDelete`: izin untuk baris tertentu. Pass `ownerDosenId` (id dosen yang tertaut ke baris itu).
 */
export function getTridharmaPermissions(session: LocalSessionPayload | null, ownerDosenId?: number | number[] | null) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";

  const userDosenId = session?.dosen_id ?? null;
  const isOwner = isAuthenticated && userDosenId !== null && ownerDosenId !== undefined && ownerDosenId !== null && (Array.isArray(ownerDosenId) ? ownerDosenId.includes(userDosenId) : ownerDosenId === userDosenId);

  const canManageOwn = isAuthenticated && canWriteTridharma(role);

  return {
    role,
    isAuthenticated,
    isOwner,
    canView: true,
    canCreate: canManageOwn,
    canManageOwn,
    canUpdate: canManageOwn && isOwner,
    canDelete: canManageOwn && isOwner,
  };
}

/**
 * Helper izin khusus bagian Pengajaran Modul 7 (PRD 5.4).
 * - Matkul: lihat oleh Dosen/Kaprodi/Staff Kaprodi; tambah/ubah/hapus hanya oleh Kaprodi & Staff Kaprodi.
 * - Kelas & Berkas Pengajaran: lihat oleh Dosen/Kaprodi/Staff Kaprodi; tambah/ubah/hapus oleh Dosen & Kaprodi (milik sendiri).
 * - Mahasiswa & Umum tidak memiliki akses sama sekali.
 */
export function getPengajaranPermissions(
  session: LocalSessionPayload | null,
  ownerDosenId?: number | null,
) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";

  const canViewPengajaran =
    isAuthenticated &&
    (role === "Dosen" || role === "Kaprodi" || isStaffKaprodiRole(role));
  const canManageMatkul =
    isAuthenticated && (role === "Kaprodi" || isStaffKaprodiRole(role));
  const canManageOwnKelasBerkas =
    isAuthenticated && (role === "Dosen" || role === "Kaprodi");

  const userDosenId = session?.dosen_id ?? null;
  const isOwner =
    canManageOwnKelasBerkas &&
    userDosenId !== null &&
    ownerDosenId !== undefined &&
    ownerDosenId !== null &&
    userDosenId === ownerDosenId;

  return {
    role,
    isAuthenticated,
    isOwner,
    canViewPengajaran,
    canManageMatkul,
    canManageOwnKelasBerkas,
    canUpdateKelasBerkas: isOwner,
    canDeleteKelasBerkas: isOwner,
  };
}

/**
 * Helper izin khusus Rekap & Pengkategorian DTPS Modul 7.
 * - Lihat: Dosen, Kaprodi, Staff Kaprodi (dan alias Admin). Mahasiswa & Umum ditolak.
 * - Kelola kategori DTPS: Kaprodi dan Staff Kaprodi (lintas seluruh dosen, tidak mensyaratkan dosen_id).
 */
export function getDtpsPermissions(session: LocalSessionPayload | null) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";

  const canViewDtps =
    isAuthenticated &&
    (role === "Dosen" || role === "Kaprodi" || isStaffKaprodiRole(role));
  const canManageDtps =
    isAuthenticated && (role === "Kaprodi" || isStaffKaprodiRole(role));

  return {
    role,
    isAuthenticated,
    canViewDtps,
    canManageDtps,
  };
}

/**
 * Helper izin menjalankan crawling (PRD 8.1).
 * `canSyncSelf`: Dosen, Kaprodi, Staff Kaprodi. Syarat sudah mengisi sinta_id dicek di handler lewat baris dosen.
 * `canSyncAny`: hanya Staff Kaprodi, untuk satu dosen (pilih) dan semua dosen.
 */
export function getSinkronPermissions(session: LocalSessionPayload | null) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";
  const staffKaprodi = isAuthenticated && isStaffKaprodiRole(role);

  return {
    role,
    isAuthenticated,
    canSyncSelf: isAuthenticated && (role === "Dosen" || role === "Kaprodi" || staffKaprodi),
    canSyncAny: staffKaprodi,
  };
}

/**
 * Helper izin untuk modul Arsip (/arsip) sesuai PRD v1.5 bagian 6.1 & 6.4.
 */
export function getArsipPermissions(session: LocalSessionPayload | null) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";
  const isDenied = !isAuthenticated || role === "Mahasiswa" || role === "Umum";
  const staffKaprodi = isAuthenticated && isStaffKaprodiRole(role);
  const kaprodi = isAuthenticated && role === "Kaprodi";

  return {
    role,
    isAuthenticated,
    canViewArsip: !isDenied,
    canViewKategori: staffKaprodi || kaprodi,
    canViewLogAktivitas: staffKaprodi || kaprodi,
    // Halaman /tridharma/dosen dan menunya di sidebar.
    canViewDaftarDosen: staffKaprodi || kaprodi,
    // Menu dan halaman /tridharma/pengajaran (PRD 5.4): Dosen, Kaprodi, Staff Kaprodi. Mahasiswa dan Umum tidak.
    canViewPengajaran: isAuthenticated && (role === "Dosen" || kaprodi || staffKaprodi),
    // Menu dan halaman /tridharma/dtps: Dosen, Kaprodi, Staff Kaprodi.
    canViewDtps: isAuthenticated && (role === "Dosen" || kaprodi || staffKaprodi),
    canManageDtps: staffKaprodi || kaprodi,
    canManageArsip: staffKaprodi,
    canManageKategori: staffKaprodi,
    canValidate: kaprodi,
    canAcc: kaprodi,
  };
}

/**
 * Helper izin halaman Profil Saya (/profil).
 * Semua pengguna yang login boleh melihat informasi akunnya; hanya Dosen dan Kaprodi
 * yang menampilkan form tambah/ubah SINTA ID pada halaman profil.
 */
export function getProfilPermissions(session: LocalSessionPayload | null) {
  const isAuthenticated = session !== null;
  const role: AppRole = isAuthenticated ? normalizeRole(session.role) : "Umum";
  const canEditSintaId =
    isAuthenticated && (role === "Dosen" || role === "Kaprodi");

  return {
    role,
    isAuthenticated,
    canViewProfil: isAuthenticated,
    canEditSintaId,
  };
}