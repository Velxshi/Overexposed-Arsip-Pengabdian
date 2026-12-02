# PRD: Modul 4 (Arsip Prodi) dan Modul 7 (Data Tridarma Dosen)

Dokumen ini adalah acuan untuk Claude Code dan pengembang. Tujuannya menjelaskan apa yang dibangun, keputusan yang sudah diambil, dan keputusan yang belum. **Bagian bertanda "Usulan" belum disetujui tim. Jangan diperlakukan sebagai keputusan final.** Bagian "Keputusan terbuka" harus ditanyakan ke pemilik proyek, bukan ditebak.

Versi: 1.52. Berdasarkan ERD versi 6.

| Versi | Tanggal    | Perubahan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0   | (awal)     | Versi awal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.1   | 2026-11-17 | Crawler diputuskan di Render Web Service gratis, on-demand, tanpa cron dan tanpa monitor ping. Alur sinkron diperjelas (warm-up, async, status di database). Aturan 7 hari berlaku untuk semua peran dan tidak bisa dipaksa. Keputusan deploy crawler ditutup.                                                                                                                                                                                                                                                                                              |
| 1.2   | 2026-11-17 | Role admin di bagian 8.1 diganti Staff Kaprodi (rute `/api/staff-kaprodi/sinkron`). Catatan "Admin belum ada di SSO" dihapus, pertanyaan hak Kaprodi ditambahkan ke bagian 12.                                                                                                                                                                                                                                                                                                                                                                              |
| 1.3   | 2026-11-17 | Pengisian `sinta_id` untuk Staff Kaprodi dibuat opsional (5.1, 8.1). Pertanyaan terbuka nomor 1 ditutup.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.4   | 2026-11-17 | Sesi disimpan di cookie terenkripsi (refresh token dienkripsi dengan kunci dari `SESSION_SECRET`). Tidak ada tabel sesi. Aturan refresh diperjelas dan risiko pencabutan sesi ditambahkan ke bagian 12.                                                                                                                                                                                                                                                                                                                                                     |
| 1.5   | 2026-11-18 | Modul 4 dirombak: hak akses per peran (6.1), validasi arsip oleh Kaprodi dengan halaman terpisah, nomor arsip dan nomor surat diisi manual, edit arsip, hapus hanya untuk status Dimusnahkan, status retensi Aktif/Inaktif/Dimusnahkan, tanggal tanpa jam. Log aktivitas diperluas ke modul 4, 7, dan login (sukses dan gagal) dengan kolom `modul`, tanpa `objek_id` dan `ip_address`. Halaman Users dihapus.                                                                                                                                              |
| 1.6   | 2026-11-19 | Penyesuaian dokumen dengan implementasi auth & RBAC aktual: login hanya `findUnique` ke `dosen` (tidak membuat/menimpa baris sebelum `sinta_id` diisi), mekanisme cookie `app_session` + `sso_refresh` terenkripsi, `src/proxy.ts` (Next.js 16), alias sementara `Admin` ke `Staff Kaprodi`, rute `/sso/logout`, `/auth/refresh`, `/login`, `/api/dev-login`, `/akses-ditolak`, dan RBAC Modul 4 & 7.                                                                                                                                                       |
| 1.7   | 2026-11-19 | Pengisian `sinta_id` (5.1 langkah 4) diperjelas: endpoint hanya menambah baris `dosen`, crawl tidak otomatis dan hanya berjalan saat tombol sinkron ditekan.                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.8   | 2026-11-21 | Modul 4 disesuaikan dengan implementasi: endpoint kategori dan arsip (6.7) berada di `/api/arsip/kategori` dan memakai `PATCH`, pencarian arsip mencakup nomor arsip, edit arsip mengosongkan `catatan_validasi`, retensi kategori minimal 1 tahun. Konvensi respons galat JSON memakai kunci `message`. Log login gagal memakai `null` (fallback UUID nol dihapus). Struktur folder dan status pengerjaan diperbarui.                                                                                                                                      |
| 1.9   | 2026-11-21 | Dosen boleh melihat Dashboard (bagian 12 nomor 13 ditutup). Endpoint `GET /api/dashboard` ditambahkan (6.3, 6.7). `pencipta_unit` arsip diisi otomatis dari nama akun yang login dan tidak bisa diubah.                                                                                                                                                                                                                                                                                                                                                     |
| 1.10  | 2026-11-21 | Endpoint `GET /api/log-aktivitas` ditambahkan (6.4, 6.7): filter modul, aksi, objek, dan rentang tanggal (batas hari WIB). Endpoint validasi arsip (`GET /api/arsip/validasi`, `PATCH /api/arsip/[id]/validasi`) dicatat di 6.7. Struktur folder dan status pengerjaan diperbarui.                                                                                                                                                                                                                                                                          |
| 1.11  | 2026-11-22 | Rekap penilaian tridarma (kolom TS, TS-1, TS-2) dan tabel "Publikasi Ilmiah Hasil Penelitian DTPS" dikeluarkan dari cakupan untuk sementara (5.5 dan 13). Ditunda, bukan dibatalkan.                                                                                                                                                                                                                                                                                                                                                                        |
| 1.12  | 2026-11-22 | Hak akses Modul 7 per peran (5.6 dan 8.1), termasuk akses baca publik tanpa login. Deploy Next.js di Vercel, crawler di Render. Crawl yang sedang berjalan menolak permintaan lain dengan pesan "sedang berjalan" (tidak diantrekan). Crawl ulang untuk status FAILED atau PARTIAL boleh sebelum 7 hari. Jeda 1,5 detik per tab. Ping warm-up hanya di halaman sinkron modul 7. Catatan untuk front-end (8.2). Keputusan terbuka 2 sampai 11 ditutup.                                                                                                       |
| 1.13  | 2026-11-22 | Hak akses bagian pengajaran (5.4): `matkul` dikelola Kaprodi dan Staff Kaprodi. `kelas` dan `berkas_pengajaran` diisi Dosen pemilik, Kaprodi dan Staff Kaprodi hanya melihat. Mahasiswa dan Umum tidak punya akses pengajaran. Pengecualian ditambahkan di 5.6. Keputusan terbuka 14 diperbarui, dan nomor 15 (Dosen melihat kelas dosen lain) ditunda.                                                                                                                                                                                                     |
| 1.14  | 2026-11-22 | CRUD data manual untuk publikasi, kegiatan (penelitian dan pengabdian), IPRS, dan buku (5.7). Kolom `sumber` (`sinta` atau `manual`) di tiap tabel data tridarma. Data manual yang duplikat dengan data SINTA ditolak. Crawl tidak mengubah atau menghapus data manual. Keputusan terbuka 14 sebagian ditutup, dan nomor 16 (data manual yang kemudian ditemukan crawl) ditambahkan.                                                                                                                                                                        |
| 1.15  | 2026-11-22 | Status data tridarma disederhanakan: kolom `status` hanya ada di `iprs`. Kolom `status` di `kegiatan` (penelitian dan pengabdian) dihapus dan crawler tidak lagi menyimpannya. Tidak ada validator atau validasi Kaprodi untuk data modul 7. Status IPRS manual langsung `Approved`, status IPRS hasil crawl mengikuti SINTA (5.3 dan 5.7). Keputusan terbuka 17 (nilai status IPRS) ditambahkan, dan 16 diberi catatan status.                                                                                                                             |
| 1.16  | 2026-11-22 | Status IPRS disatukan menjadi `Diterima`: IPRS manual berstatus `Diterima`, dan status SINTA `Granted` atau `Diterima` disimpan sebagai `Diterima`. Keputusan terbuka 17 dan 16 ditutup (data manual yang ditemukan crawl digabung menjadi satu baris).                                                                                                                                                                                                                                                                                                     |
| 1.17  | 2026-11-22 | Koreksi 1.16: status IPRS hasil crawl disimpan **apa adanya** dari SINTA (misalnya `Granted` atau `Diterima`), tidak dipetakan. Hanya IPRS manual yang diisi `Diterima`.                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.18  | 2026-11-22 | Penulis dan peserta data manual (5.7): `publikasi.penulis`, `iprs.pemegang`, `iprs.inventor`, dan `buku.penulis` berupa satu teks bebas dipisah `;`. Peserta `kegiatan` tetap dipecah per baris di `kegiatan_anggota` dengan `peran`. Fitur "Tautkan ke saya" untuk data manual milik orang lain yang terdeteksi duplikat (5.7 dan 8.2). Keputusan terbuka 18 (nilai `publikasi_dosen.source` untuk data manual) ditambahkan.                                                                                                                               |
| 1.19  | 2026-11-22 | Usulan di 5.7 disetujui menjadi keputusan: aturan hapus saat ada dosen lain yang tertaut, penolakan kegiatan manual untuk dosen yang belum pernah sinkron, dan bentuk form kegiatan (`peran_saya`, `ketua`, `anggota_lain`). Keputusan terbuka 18 ditutup: `publikasi_dosen.source` untuk data manual bernilai `manual`.                                                                                                                                                                                                                                    |
| 1.20  | 2026-11-23 | Data manual yang duplikat dengan data `sumber = manual` milik dosen lain kini **otomatis ditautkan** (balas `200`, `ditautkan = true`), tanpa tombol "Tautkan ke saya" dan tanpa endpoint `tautkan` (5.7, 8.2). Duplikat dengan data SINTA tetap `409`. Form kegiatan memakai satu kolom `tim`: nama pertama `ketua`, berikutnya `anggota` (5.7). `kuartil` dan `akreditasi` publikasi manual opsional (5.7). Penegasan baca data per dosen lewat filter `dosen_id` (5.8). Enum `PublikasiSource` perlu nilai `manual`.                                     |
| 1.21  | 2026-11-23 | Daftar endpoint baca data tridarma ditetapkan (5.9): `GET /api/tridarma/{dosen,publikasi,kegiatan,iprs,buku}` dan detail `[id]`, data satu dosen lewat query `dosen_id` (bukan path), `kegiatan` satu route dengan `jenis`. Default dosen yang login diatur front-end (8.2). Semua perubahan skema modul 7 (hapus `kegiatan.status`, kolom `sumber`, nilai `manual` di enum `PublikasiSource`) dipusatkan dalam satu migrasi di issue pertama (5.3, 14). Tidak ada perubahan skema untuk kolom `tim` kegiatan: hanya field form (5.7).                      |
| 1.22  | 2026-11-23 | Migrasi skema modul 7 dibuat (issue #12, 5.3): enum `SumberData` (`sinta`, `manual`) untuk kolom `sumber`, nilai `manual` di `PublikasiSource`, `kegiatan.status` dihapus. Crawler tidak lagi membaca atau menulis status kegiatan. Konstanta `STATUS_IPRS_MANUAL` di `src/lib/tridarma.ts`.                                                                                                                                                                                                                                                                |
| 1.23  | 2026-11-23 | Aturan penggabungan baris manual oleh crawl diperjelas per tabel (issue #13, 5.3): kolom kosong (`NULL`, teks kosong, atau dana 0) diisi dari SINTA, kolom terisi tidak ditimpa, `iprs.status` selalu mengikuti SINTA, `sumber` menjadi `sinta`. Crawler tidak punya perintah hapus.                                                                                                                                                                                                                                                                        |
| 1.24  | 2026-11-23 | Data `sumber = sinta` boleh diubah dan dihapus lewat CRUD oleh dosen yang tertaut (5.7). Aturan hapus berlaku untuk semua sumber: bila masih ada dosen lain yang tertaut, hanya tautan pengguna yang dilepas. `bisa_diubah` (5.9) dan tombol ubah/hapus (8.2) tidak lagi terbatas pada data manual. ACC/validasi data dosen lain dihapus dari RBAC modul 7, dan Staff Kaprodi ikut boleh mengubah data milik sendiri sesuai 5.6. Keputusan terbuka 19 dan 20 ditambahkan.                                                                                   |
| 1.25  | 2026-11-23 | Keputusan terbuka 19 ditutup: data SINTA yang diubah lewat CRUD berubah menjadi `sumber = manual`. Keputusan 20 ditutup: data SINTA yang dihapus boleh muncul lagi saat crawl. Keputusan terbuka 21 ditambahkan (perlindungan isian dosen hanya bertahan satu kali crawl karena aturan gabung 5.3).                                                                                                                                                                                                                                                         |
| 1.26  | 2026-11-23 | Keputusan 21 ditutup dengan pilihan (b): baris `manual` tetap `manual` saat ditemukan crawl, jadi crawl selalu hanya mengisi kolom kosong (5.3, 8). Keputusan 16 diubah sesuai itu. Loader tidak lagi mengubah `sumber` saat `ON CONFLICT`.                                                                                                                                                                                                                                                                                                                 |
| 1.27  | 2026-11-23 | Fungsi kunci anti-dobel dan normalisasi nama di Next.js (issue #14, 5.3): `src/lib/kunci.ts` (`normTeks`, `kunciPublikasi`, `kunciKegiatan`, `kunciIprs`, `kunciBuku`, `normNama`), port dari `loader.py` tanpa aturan baru. Aturan kunci per tabel di `loader.py` dipindah ke fungsi `kunci_publikasi`, `kunci_kegiatan`, `kunci_iprs`, `kunci_buku` (hasil tidak berubah). Fixture bersama `crawler/tests/fixtures/kunci.json` dipakai Vitest dan `unittest`.                                                                                             |
| 1.28  | 2026-11-23 | Layanan FastAPI crawler (issue #15, 8.3): antrean diganti kunci tunggal (permintaan saat crawl berjalan dibalas `409`), `POST /sync` menerima `sinta_id` opsional serta `pemicu_id` dan `pemicu_nama` untuk `log_aktivitas`, aturan 7 hari dan pemesanan `IN_PROGRESS` dikerjakan atomik di layanan, pembersihan `IN_PROGRESS` hanya untuk yang lebih tua dari `SISA_IN_PROGRESS_MENIT`. Bawaan jeda tab 1,5 detik. `requirement.txt` diganti nama menjadi `requirements.txt`, `Dockerfile` dan `.env.example` diisi.                                       |
| 1.29  | 2026-11-24 | Route Next.js sinkron (issue #16, 8.4): `POST /api/dosen/sinkron`, `POST /api/staff-kaprodi/sinkron`, `GET /api/dosen/sinkron/status`, dan `GET /api/crawler/health`. Pemesanan `IN_PROGRESS` lewat `updateMany` dengan cabang `NULL` eksplisit, pesanan dikembalikan bila layanan crawler tidak jadi menjalankan crawl. Ping warm-up hanya untuk peran yang boleh sinkron (Dosen, Kaprodi, Staff Kaprodi), rute `/api/crawler` ditambahkan ke RBAC. Satu sinkron menghasilkan dua baris `log_aktivitas`: permintaan (Next.js) dan hasil (layanan crawler). |
| 1.30  | 2026-11-24 | Nilai klaim `role` untuk Staff Kaprodi dari SSO ternyata `Staff_Kaprodi` (dengan garis bawah), bukan `Staff Kaprodi`. Kode disesuaikan (`SsoRole`, `normalizeRole`, `isStaffKaprodiRole`, `PERAN_DENGAN_DOSEN`, `ROLE_BOLEH_ISI_SINTA_ID`, `/api/dev-login`, `/auth/callback`) beserta tesnya. Di dokumen ini "Staff Kaprodi" tetap dipakai sebagai nama peran, nilai tekniknya `Staff_Kaprodi` (bagian 4).                                                                                                                                                 |
| 1.31  | 2026-11-24 | Penegasan di 5.3: tautan `publikasi_dosen` hanya berasal dari daftar SINTA dosen yang di-crawl, bukan dari kecocokan nama di `penulis`. Paper yang memuat nama dosen tetapi tidak ada di halaman SINTA dosen itu tidak ditautkan, dan crawl ulang tidak mengubahnya. Tidak ada perubahan kode.                                                                                                                                                                                                                                                              |
| 1.32  | 2026-11-24 | Endpoint baca data tridarma (issue #17, 5.9): `GET /api/tridarma/{dosen,publikasi,kegiatan,iprs,buku}` dan detail `[id]`, terbuka untuk semua peran termasuk Umum. Bentuk respons, urutan, batas pagination, dan `bisa_diubah` dirinci di 5.9. Daftar dosen memakai halaman bawaan 100 (maksimal 200) karena dipakai untuk dropdown. `user_id` dan kolom kunci anti-dobel tidak ikut ke respons. Tidak ada perubahan skema dan RBAC.                                                                                                                        |
| 1.33  | 2026-11-24 | Filter endpoint baca tridarma disesuaikan dengan desain (5.9): publikasi `akreditasi` (gabungan kolom kuartil dan akreditasi) dan `sumber_artikel` (nilai `publikasi_dosen.source`, alias `sumber`), kegiatan `skema`, iprs `status` dan `jenis`, buku `kategori`. Filter teks bebas cocok persis tanpa membedakan huruf besar kecil. Koleksi Bruno ditambahkan di folder `bruno/`.                                                                                                                                                                         |
| 1.34  | 2026-11-24 | Pilihan filter akreditasi publikasi ditetapkan tetap: `Q1` sampai `Q4` (kolom `kuartil`, Scopus) dan `SINTA 1` sampai `SINTA 6` (kolom `akreditasi`, jurnal lokal), tidak dibaca dari database (5.9). Endpoint baru `GET /api/tridarma/opsi?untuk=` mengembalikan pilihan dropdown filter (combobox yang bisa diketik): tahun, skema, status, jenis, dan kategori dari data, akreditasi dan sumber_artikel tetap. Koleksi Bruno diperluas ke 50 request.                                                                                                    |
| 1.35  | 2026-11-24 | Keputusan terbuka nomor 22 ditambahkan: pencocokan nama untuk tautan publikasi, HKI, dan buku (12). Masih dibahas tim, belum ada perubahan kode atau skema. Aturan 5.3 dan 5.7 yang berlaku tetap: teks penulis tidak dicocokkan.                                                                                                                                                                                                                                                                                                                           |
| 1.36  | 2026-11-24 | Cabang CRUD manual buku digabung dengan endpoint baca #17. `POST /api/tridarma/buku` serta `PATCH` dan `DELETE /api/tridarma/buku/[id]` berbagi file route dengan `GET` (5.9). Log aktivitas memakai `objek = buku` (6.4). Pembantu tulis modul 7 ada di `src/lib/tridarma.ts` (`requireTridarmaWriter`, `parseTridarmaJsonBody`, `parseTridarmaIdParam`), validasi buku di `src/lib/buku.ts`. Rincian aturan CRUD buku mengikuti 5.7 dan belum dirinci terpisah.                                                                                           |
| 1.37  | 2026-11-24 | CRUD manual kegiatan (issue #19, 5.7): `POST /api/tridarma/kegiatan`, `PATCH` dan `DELETE /api/tridarma/kegiatan/[id]` untuk penelitian dan pengabdian. Peserta lewat satu kolom `tim`, dipecah menjadi baris `kegiatan_anggota` (nama pertama ketua), nama pengguna wajib ada di tim, pengguna yang belum sinkron ditolak, field `status` ditolak `400`, duplikat manual ditautkan otomatis. Log aktivitas memakai `objek = kegiatan` (6.4). Rincian di 5.7.                                                                                               |
| 1.38  | 2026-11-30 | Perbaikan tombol sinkron front-end (`src/components/Tridharma/SinkronButton.tsx`, 8.2 dan 8.4): status dibaca dari `data.sync_status` (sebelumnya dari tingkat luar, sehingga tombol terus menampilkan "Menyinkronkan..."), hanya respons `202` yang dipantau, tombol nonaktif sampai `/api/crawler/health` membalas `200`, dan pemantauan dilanjutkan bila halaman dimuat ulang saat sinkron berjalan. Tidak ada perubahan back-end. |
| 1.39  | 2026-11-30 | Halaman Dosen di front-end (`/tridharma/dosen`, 8.5): total dosen dan tabel dosen dengan tombol tarik data per dosen. Hanya Kaprodi (lihat saja, tombol nonaktif) dan Staff Kaprodi; peran lain ditolak dan menu sidebar disembunyikan. Logika ping dan pemantauan status dipindah ke `src/components/Tridharma/sinkron-klien.ts`. Aturan RBAC halaman ditambahkan di `src/lib/rbac.ts`. Tombol "Tarik Data Semua Dosen" dengan dialog konfirmasi berada sejajar dengan kartu total dosen. Tidak ada perubahan API dan skema. |
| 1.40  | 2026-11-30 | Halaman detail data tridarma di front-end (`/tridharma/{publikasi,penelitian,pengabdian,hki,buku}/[id]`, 8.6). Ikon mata di tabel kini membuka halaman detail, bukan situs luar; tautan sumber dan profil SINTA dipindah ke halaman detail. `HapusTridharmaButton` mendapat `redirectTo`. Tidak ada perubahan API, skema, dan RBAC. |
| 1.41  | 2026-11-30 | Isian nama di semua form tridarma front-end memakai satu komponen (`src/components/Tridharma/InputPenulis.tsx`): satu baris dipisah `;` (5.7). HKI punya isian Inventor (wajib saat tambah) dan Pemegang (opsional), Buku punya isian Penulis, keduanya bisa diubah saat edit dan hanya dikirim bila diubah; pemilih anggota dosen dan mahasiswa dihapus beserta pembantunya di `src/lib/hki-config.ts`. `backfill_anggota` di crawler hanya menyambungkan nama yang cocok tepat satu dosen (5.3). Tidak ada perubahan API dan skema. |
| 1.42  | 2026-11-30 | Keputusan penautan otomatis diubah (5.7): data yang ditambahkan manual dan sudah ada (kunci sama) ditautkan ke pengguna yang belum tertaut, **baik `sumber = sinta` maupun `manual`** (sebelumnya data SINTA ditolak `409`). Nama dosen ditambahkan di akhir teks `penulis` (publikasi, buku) atau `inventor` (IPRS), atau sebagai anggota kegiatan, bila belum ada; data SINTA yang diubah karena itu menjadi `manual`. Penerapan di `src/lib/nama-penulis.ts`. Kelima form tambah menampilkan pesan balasan (termasuk pesan "sudah dihubungkan") sebagai toast sebelum kembali ke daftar (`src/components/Tridharma/toast-tambah.ts`). Tidak ada perubahan skema. |
| 1.43  | 2026-12-01 | Ubah `sinta_id` oleh pemilik akun (5.1): satu endpoint untuk tambah dan ubah. Data hasil crawl di baris dosen dikosongkan dan tautan SINTA dilepas, lalu pengguna diminta tarik data ulang. Data yang tidak lagi tertaut ke siapa pun dihapus (5.7). Tidak ada perubahan skema. |
| 1.44  | 2026-12-01 | Endpoint `GET /api/profil` untuk menu Profil Saya (6.5): data sesi SSO ditambah `sinta_id` dari tabel `dosen`, untuk semua peran yang login. Aturan `/api/profil` ditambahkan di `src/lib/rbac.ts`. Tidak ada perubahan skema. Ubah `sinta_id` (5.1) belum dibangun. |
| 1.45  | 2026-12-01 | Tambah dan ubah `sinta_id` dibangun sebagai `PUT /api/profil` (5.1, 6.5), logika di `src/lib/sinta-id.ts`. `POST /api/dosen/sinta-id` dihapus (galat baru memakai kunci `message`). Aturan pelepasan tautan di 5.1 dikoreksi: tautan HKI, buku, dan kegiatan tidak menyimpan asalnya, jadi mengikuti `sumber` data; nama anggota kegiatan tidak dihapus. Ubah ditolak saat sinkron berjalan. Tidak ada perubahan skema. |
| 1.46  | 2026-12-01 | Skor dan metrik SINTA tampil di dashboard tridarma saat satu dosen dipilih (8.7). Front-end saja, memakai `GET /api/tridarma/dosen/[id]` yang sudah ada. Tidak ada perubahan API dan skema. |
| 1.47  | 2026-12-01 | Daftar "Pilih Dosen" di dashboard dan lima halaman data tridarma menyembunyikan dosen yang sedang ditampilkan; kartu dosen milik akun yang login muncul paling depan dengan penanda "Anda" saat dosen lain ditampilkan (8.2). Front-end saja. |
| 1.48  | 2026-12-01 | Nama penulis di front-end tridarma diambil dari teks data, bukan dosen tertaut: tabel publikasi dan buku menampilkan "Penulis", tabel HKI "Inventor" (menggantikan "Ketua"), begitu juga aktivitas buku di dashboard (5.7). Formulir edit publikasi tidak lagi mengisi penulis dari dosen tertaut atau nama sendiri, dan hanya mengirim penulis bila diubah. Tidak ada perubahan API dan skema. |
| 1.49  | 2026-12-01 | Pencocokan cadangan untuk IPRS dan buku (5.3): bila kunci tidak ketemu, judul dan tahun sama dan nomor permohonan atau ISBN kosong di salah satu sisi dianggap data yang sama, di API (`src/lib/serupa.ts`) dan crawler (`kunci_serupa`). Formulir front-end dilengkapi: nomor permohonan (HKI), tempat terbit (buku), skema (pengabdian), serta penerbit, link, sitasi, dan pilihan kuartil dan akreditasi terpisah (publikasi). Diperbaiki: edit pengabdian menghapus skema dan edit publikasi menghapus akreditasi. Tidak ada perubahan skema database. |
| 1.50  | 2026-12-01 | Pengecekan "nama sudah ada" saat penautan otomatis mengenali nama yang disingkat (5.7, `src/lib/nama-penulis.ts`). Hanya menentukan perlu tidaknya nama ditambahkan ke teks, bukan siapa yang tertaut. Tidak ada perubahan API dan skema. |
| 1.51  | 2026-12-01 | Saat dosen menambah kegiatan yang sudah ada, baris anggota tanpa pemilik yang namanya disingkat ditautkan kepadanya bila tepat satu yang cocok (5.7). Edit menerima nama singkatan yang sudah tertaut, dan baris lama milik sendiri dihapus bila namanya diganti. Crawl tetap mencocokkan nama persis. Tidak ada perubahan API dan skema. |
| 1.52  | 2026-12-02 | Deploy crawler di Render memakai Docker (8): skrip `render-build.sh` dan `render-start.sh` (salinan template Selenium yang tidak dipakai) dihapus, `crawler/.dockerignore` ditambahkan, dan `DATABASE_URL` layanan Python dikoreksi menjadi URL pooled (sebelumnya tertulis URL langsung di daftar variabel). Tidak ada perubahan kode dan skema. |

---

## 1. Ringkasan

Proyek kelas Sistem Informasi RPL (UPI Kampus Cibiru) berisi 10 modul yang dijadikan microservice dengan login SSO bersama (SACIBIRU). Tim ini memegang dua modul:

- **Modul 4, Arsip Prodi.** Web untuk mengelola arsip surat dan dokumen program studi.
- **Modul 7, Data Tridarma Dosen.** Mengumpulkan data penelitian, pengabdian, publikasi, buku, IPRS, dan pengajaran dosen. Sebagian data diambil dari SINTA publik lewat crawler, sebagian lagi bisa diisi manual oleh dosen.

Kedua modul berada di **satu aplikasi Next.js dengan satu database**. Pengembang yang memakai Claude Code ini memegang **back-end** (API, database, integrasi SSO, layanan crawler). Front-end dikerjakan orang lain di repo yang sama.

## 2. Tech stack

| Bagian             | Pilihan                                                         |
| ------------------ | --------------------------------------------------------------- |
| Aplikasi           | Next.js (monolith: front-end dan back-end dalam satu repo)      |
| Deploy Next.js     | **Vercel** (keputusan 2026-11-22).                              |
| Database           | Postgres di Neon                                                |
| ORM dan migrasi    | Prisma (Prisma memiliki skema)                                  |
| Verifikasi JWT SSO | `jose`                                                          |
| Crawler            | Python, dibungkus layanan FastAPI terpisah di folder `crawler/` |
| Library Python     | `requests`, `beautifulsoup4`, `psycopg` (v3)                    |
| Deploy crawler     | **Render Web Service paket gratis** (lihat bagian 8).           |

Database sebelumnya MariaDB (dump `db_belajarcrawling`). Sekarang Postgres, jadi kode dan skema lama perlu disesuaikan (lihat bagian 9).

## 3. Batas tanggung jawab

**Ada di repo ini:** Modul 4 dan Modul 7, termasuk sisi klien SSO (login dan callback) dan layanan crawler.

**Tidak ada di repo ini:** server SSO, tabel user SSO, dan password. Semua itu ada di repo dan database SSO yang terpisah. Modul ini tidak boleh menyimpan password atau membuat tabel user.

Relasi ke pengguna SSO memakai `user_id` (UUID, nilai klaim `sub`) **tanpa foreign key** lintas database.

## 4. Integrasi SSO (sisi klien)

SSO memakai OAuth 2.0 Authorization Code, PKCE (S256), dan access token JWT RS256. Alurnya:

1. Pengguna klik kartu modul di Menu Utama SSO, lalu SSO mengalihkan ke `launch_url` modul (`/sso/login`).
2. Modul membuat `state` dan PKCE, menyimpannya di cookie `httpOnly`, lalu mengalihkan ke `{SSO}/api/sso/authorize`.
3. Setelah login, SSO mengalihkan ke `redirect_uri` (`/auth/callback`) membawa `code` dan `state`.
4. Modul memastikan `state` cocok, lalu dari backend menukar `code` ke `{SSO}/api/sso/token` (dengan `client_secret` dan `code_verifier`).
5. Modul memverifikasi JWT dengan `jose` (`algorithms: ["RS256"]`, `issuer`, `audience`) dan kunci publik dari `{SSO}/api/sso/jwks`.
6. Modul membuat sesi lokal tanpa tabel sesi di database menggunakan cookie `httpOnly`, `secure` (di production), `sameSite=lax`: `app_session` (JWT HS256 berumur 15 menit sesuai `exp` access token, memuat `sub`, `dosen_id`, `name`, `email`, `nip`, `role`) dan `sso_refresh` (JWE terenkripsi AES-256-GCM dengan kunci SHA-256 turunan dari `SESSION_SECRET`, berumur 30 hari). Cookie sementara `sso_tx` (10 menit) dipakai untuk menyimpan `state` dan PKCE `code_verifier` selama proses login.

Aturan penting:

- Klaim token: `sub`, `name`, `email`, `nip`, `role`, `iss`, `aud`, `exp`. Pakai `sub` sebagai kunci akun.
- Umur access token 15 menit, refresh token 30 hari dan **dirotasi** setiap dipakai. Setiap refresh yang berhasil menulis ulang `app_session` dan `sso_refresh` terenkripsi dengan token terbaru. Memakai token lama membatalkan seluruh rantai. Di dalam satu instance server, pembaruan token dijalankan dengan _single-flight deduplication_ (`inFlightRefreshes`), tetapi lintas instance serverless tetap tidak ada lock database terpusat. Refresh hanya dilakukan saat `app_session` habis, dan kegagalan `invalid_grant`/`invalid_client` menghapus cookie sesi dan mengarahkan ke `/sso/login` (gangguan `5xx` atau jaringan tidak menghapus cookie).
- Pembaruan sesi otomatis berjalan di `src/proxy.ts` (Next.js 16 Proxy) maupun lewat endpoint `POST /auth/refresh`.
- Logout (`GET /sso/logout`): hapus cookie sesi lokal (`app_session`, `sso_refresh`, `sso_tx`), lalu alihkan ke `{SSO}/api/sso/logout` dengan `client_id` dan `post_logout_redirect_uri`.
- Login sukses dan gagal dicatat di `log_aktivitas` (`modul`: `auth`, `aksi`: `login` / `login_gagal`, `objek`: `sso`, `detail`: alasan gagal atau role login). Saat gagal, `user_id` dan `user_nama` bernilai `null`. Penulisan log lewat helper `catatLog` (`src/lib/log-aktivitas.ts`); `recordAuthLog` (`src/lib/auth-log.ts`) adalah pintasan untuk login. Kegagalan menulis log hanya dicatat ke console dan tidak membatalkan operasi utama. Galat konfigurasi di callback (`SESSION_SECRET` atau konfigurasi SSO kosong) belum dicatat sebagai `login_gagal`.
- `client_secret` hanya di environment server. Tidak boleh berawalan `NEXT_PUBLIC_`, tidak boleh masuk repo.

Role dari SSO: **`Kaprodi`, `Dosen`, `Staff_Kaprodi`, `Mahasiswa`.** Nilai klaim `role` untuk Staff Kaprodi ditulis `Staff_Kaprodi` (dengan garis bawah, dicek ke SSO 2026-11-24). Di seluruh dokumen ini "Staff Kaprodi" hanya nama peran dalam kalimat, sedangkan nilai yang dibandingkan di kode, sesi, dan parameter `role` di `/api/dev-login` adalah `Staff_Kaprodi`. Sesi lama yang masih memuat `Staff Kaprodi` (dengan spasi) dibaca sebagai `Umum` sampai login ulang atau refresh. Catatan: dokumen SSO v1.0 masih menyebut `Admin` dan belum memuat `Staff Kaprodi` dan `Mahasiswa`. Perubahan itu harus dilakukan oleh tim SSO. Sampai itu selesai, modul sementara menerima **`Admin` sebagai alias `Staff Kaprodi`**, serta **`Umum`** untuk pengunjung tanpa sesi pada rute baca publik (`/tridharma`).

Variabel lingkungan: `SSO_URL` (tanpa `/` akhir, harus sama dengan klaim `iss`), `SSO_CLIENT_ID`, `SSO_CLIENT_SECRET`, `SSO_REDIRECT_URI`, `SSO_POST_LOGOUT_URI` (opsional), `SESSION_SECRET`.

`SESSION_SECRET` dipakai untuk mengenkripsi refresh token. Mengubahnya membuat semua sesi aktif tidak bisa dibaca, sehingga semua user harus login ulang. Nilainya berbeda untuk setiap aplikasi dan tidak dibagi antar modul.

Pendaftaran modul ke pengelola SSO (`client_id`, `launch_url`, `redirect_uri`, role yang boleh masuk) dilakukan manual oleh tim. Karena Modul 4 dan 7 satu aplikasi, cukup satu `client_id`.

## 5. Modul 7: Data Tridarma Dosen

### 5.1 Tabel `dosen` dan pendaftaran dosen

Tabel `dosen` **hanya berisi pengguna yang sudah mengisi `sinta_id`**. Mahasiswa tidak pernah masuk tabel ini. Staff Kaprodi masuk hanya bila mengisi `sinta_id`.

Alur login pertama:

1. Pengguna login lewat SSO (`/sso/login` → `/auth/callback`). Saat callback (maupun `/auth/refresh` dan `/api/dev-login`), backend **tidak membuat baris baru dan tidak menimpa baris `dosen`**, melainkan hanya mencari baris yang sudah ada lewat `findUnique` berdasarkan `user_id = sub`. Bila belum ada, `dosen_id` di sesi bernilai `null`.
2. Bila role `Mahasiswa` (atau `Umum`), tidak ada baris `dosen` dan tidak diminta `sinta_id`.
3. Bila role `Kaprodi` atau `Dosen` dan `dosen_id` di sesi masih `null` (belum ada baris `dosen` dengan `user_id = sub`), pengguna diminta mengisi `sinta_id` di aplikasi. Untuk `Staff Kaprodi`, pengisian `sinta_id` **boleh dilewati**. Staff Kaprodi yang melewati tidak punya baris `dosen`, dan bisa mengisi `sinta_id` kapan saja nanti.
4. Setelah `sinta_id` diisi (lewat `PUT /api/profil`), barulah baris `dosen` dibuat dengan `user_id = sub` dan cookie `app_session` diperbarui dengan `dosen_id`. Endpoint ini **hanya menambah baris `dosen`**. Crawl tidak dijalankan otomatis. Kolom `nama`, `nama_normal`, `afiliasi`, `departemen`, skor, dan metrik tetap kosong sampai pengguna menekan tombol sinkron (8.1). Baris baru itu belum punya `sync_status` dan `last_synced_at`, sehingga aturan 7 hari langsung membolehkan sinkron pertama.
5. Login berikutnya langsung menemukan baris `dosen` lewat `user_id` dan menyimpan `dosen.id` ke `app_session.dosen_id`.

Aturan:

- `dosen.user_id` wajib dan unik. `dosen.sinta_id` unik (target desain wajib diisi; pada migrasi saat ini sementara nullable agar selaras dengan penyesuaian sebelumnya, dan aman dikembalikan `NOT NULL` setelah pengisian lewat `PUT /api/profil` aktif).
- **Tidak ada `email` dan `nip` di tabel `dosen`.** Hubungan ke SSO hanya lewat `user_id`. Tidak ada pencocokan nama ke SSO.
- `dosen.nama` dan `nama_normal` tetap berasal dari SINTA, karena `nama_normal` dipakai mencocokkan nama ketua dan anggota di `kegiatan_anggota` (juga dari SINTA). Jangan menimpanya dengan nama SSO. Nama tampilan di aplikasi diambil dari sesi SSO.
- Tiga baris `dosen` di dump lama adalah data uji dari masa sebelum SSO. Buang, jangan di-seed.

**Ubah `sinta_id` (keputusan 2026-12-01).** Hanya pemilik akun yang bisa mengubah `sinta_id` miliknya, termasuk Staff Kaprodi terhadap dirinya sendiri. Tambah dan ubah memakai satu endpoint, `PUT /api/profil` dengan body `{ "sinta_id": "..." }` (angka, 1 sampai 20 digit):

| Kondisi | Respons |
| --- | --- |
| Belum punya baris `dosen` | `201`, baris dibuat |
| `sinta_id` sama dengan yang tersimpan | `200` "SINTA ID tidak berubah." |
| `sinta_id` diganti | `200` "Data SINTA lama sudah dihapus. Silakan tarik data SINTA ulang." |
| Dipakai akun lain, atau dosen itu sedang disinkron (`IN_PROGRESS`) | `409` |
| Body tidak valid, tanpa login, peran Mahasiswa atau Umum | `400`, `401`, `403` |

Sukses berbentuk `{ "message", "data": { dosen_id, sinta_id, diganti } }` dan menulis ulang cookie `app_session`. Saat diganti, dalam satu transaksi:

- Kolom hasil crawl di baris `dosen` dikosongkan: `nama`, `nama_normal`, `afiliasi`, `departemen`, `sync_status`, dan `last_synced_at`, beserta baris `sinta_skor` dan `sinta_metrik`. `crawl_log` dibiarkan sebagai riwayat. Aturan 7 hari otomatis membolehkan sinkron ulang.
- Tautan yang dilepas: `publikasi_dosen` dengan `source` selain `manual`. Untuk `iprs_dosen`, `buku_dosen`, dan `kegiatan_anggota`, yang tidak menyimpan asal tautan, tautan ke data `sumber = sinta`. Pada kegiatan hanya `dosen_id` yang dikosongkan; nama anggota tetap.
- Data yang tautannya baru dilepas dan tidak lagi tertaut ke siapa pun dihapus. Untuk kegiatan, "tertaut" berarti ada anggota dengan `dosen_id` terisi (5.7). Data SINTA yang terhapus boleh muncul lagi saat crawl (12 nomor 28).
- Akibat yang diterima: tautan HKI, buku, dan kegiatan `sinta` hasil penautan otomatis ikut terlepas, sedangkan data dari profil lama yang sudah menjadi `manual` tetap tertaut pada ketiga jenis itu. Publikasi mengikuti `source` tautannya, bukan `sumber` data.
- Dicatat di `log_aktivitas` (`modul = 7`, `aksi = ubah`, `objek = dosen`) dengan `sinta_id` lama, baru, dan jumlah data terhapus.

### 5.2 Sumber data: SINTA publik

SINTA diambil **tanpa login**. Halaman publik hanya menampilkan sekitar 10 item pertama per tab, jadi data bisa terpotong (dicatat di `crawl_log.terpotong`). Login SINTA dengan akun dosen masih berupa opsi, belum dicoba, dan butuh persetujuan dosen. **Jangan diimplementasikan.**

Data yang diambil per dosen: profil (nama, afiliasi, departemen), skor SINTA, metrik (Scopus, Google Scholar, WOS), dan 8 tab: Scopus, Garuda, Google Scholar, RAMA, Penelitian, Pengabdian, IPR (HKI), Buku.

### 5.3 Aturan pemrosesan data (sudah ditetapkan)

- **Anti-dobel.** Kunci dibuat dari teks yang dinormalisasi (huruf kecil, tanpa tanda baca), lalu di-hash md5. `publikasi.judul_hash = md5(norm(judul))`. `kegiatan.kunci = md5(jenis | judul | tahun)`. `iprs.kunci` dari nomor permohonan, atau judul dan tahun bila kosong. `buku.kunci` dari ISBN, atau judul dan tahun bila kosong. Kunci yang sama dipakai untuk data manual (5.7).
  - Penerapan (issue #14): Python di `crawler/app/loader.py` (`kunci_publikasi`, `kunci_kegiatan`, `kunci_iprs`, `kunci_buku`, `norm_nama`) menjadi acuan, dan `src/lib/kunci.ts` adalah padanannya untuk Next.js (`kunciPublikasi`, `kunciKegiatan`, `kunciIprs`, `kunciBuku`, `normNama`). Nomor permohonan dipotong 100 karakter dan ISBN 50 karakter sebelum di-hash, sesuai panjang kolom. Keduanya dicek terhadap fixture yang sama, `crawler/tests/fixtures/kunci.json`. Mengubah aturan di satu sisi wajib diikuti sisi lain dan fixture.
  - Pencocokan cadangan `iprs` dan `buku` (keputusan 2026-12-01): bila kunci tidak ketemu, baris dengan judul (dinormalisasi) dan tahun yang sama dianggap data yang sama **hanya bila nomor permohonan atau ISBN kosong di salah satu sisi**. Dua nomor yang berbeda tetap dua data, dan bila lebih dari satu baris cocok tidak ada yang dipilih. Berlaku saat tambah manual (lalu ditautkan, 5.7) dan saat crawl. Bila crawl membawa nomor untuk baris yang belum bernomor, `kunci` baris itu dipindah ke kunci nomor. `publikasi` (judul) dan `kegiatan` (jenis, judul, tahun) tidak berubah. Tidak berlaku saat edit.
  - Catatan perilaku: `norm` kunci tidak membuang aksen, jadi "Análisis" dan "Análisis" (aksen terurai/NFD) menghasilkan kunci berbeda. Ini perilaku lama yang dipertahankan supaya `judul_hash` lama tetap cocok. `normNama` membuang aksen, sama dengan `norm_nama`.
- **Tautan publikasi mengikuti daftar SINTA tiap dosen.** Baris `publikasi_dosen` hanya dibuat dari daftar SINTA dosen yang sedang di-crawl, bukan dari kecocokan nama di kolom `penulis`. Paper yang memuat nama dosen B tetapi tidak ada di halaman SINTA dosen B tidak ditautkan ke B, walaupun dosen A yang punya paper itu sudah di-crawl. Ini bukan bug, dan crawl ulang tidak mengubahnya: daftar yang sudah lengkap menghasilkan hasil sama, sedangkan tab yang terpotong batas SINTA publik (sekitar 10 item) tetap terpotong. Urutan nama di `penulis` (misalnya `Muhammad, Raditya`) tidak berpengaruh karena teks itu tidak dicocokkan (5.7). Pencocokan nama untuk publikasi, HKI, dan buku belum diputuskan (12 nomor 22). Untuk kegiatan, pencocokan nama sudah berlaku (`kegiatan_anggota`, aturan di atas).
- **Upsert.** Crawl ulang tidak menambah baris ganda, hanya memperbarui.
- **Publikasi.** `sitasi` memakai nilai tertinggi (`GREATEST`). Kolom lain diisi hanya bila masih kosong (`COALESCE`).
- **Urutan sumber saat simpan:** Scopus, Garuda, Google Scholar SINTA, RAMA. Nilai `publikasi_dosen.source`: `sinta_scopus`, `sinta_garuda`, `sinta_googlescholar`, `sinta_rama`.
- **Ketua dan anggota kegiatan.** `nama` disimpan apa adanya, `nama_normal` hasil normalisasi. Dicocokkan ke `dosen.nama_normal` hanya bila cocok tepat satu baris. Yang tidak cocok tetap tersimpan dengan `dosen_id` NULL.
  - Penyambungan ulang (`backfill_anggota`, dijalankan setelah crawl) memakai syarat yang sama: nama yang dimiliki lebih dari satu dosen, atau kosong, tidak disambungkan. Dites di `crawler/tests/test_backfill.py`.
- **Gelar dibuang saat normalisasi** (Dr., Prof., S.Kom., M.T., dst).
- **Tab gagal tidak menimpa data lama.** Kegagalan dicatat di `crawl_log`.
- **Status sinkron (`sync_status`).** `IN_PROGRESS` saat berjalan. `SUCCESS` (dan `last_synced_at` diisi) bila semua tab berhasil. `PARTIAL` bila sebagian gagal. `FAILED` bila semua gagal. Sisa `IN_PROGRESS` yang sudah lama dianggap `FAILED`.
- **Aturan 7 hari.** Dosen diproses bila belum pernah sinkron, atau `last_synced_at` sudah lebih dari 7 hari lalu. **Aturan ini berlaku untuk semua peran, termasuk Staff Kaprodi. Tidak ada opsi paksa.** Dosen yang masih dalam 7 hari dilewati dan dicatat sebagai dilewati.
  - **Pengecualian (keputusan 2026-11-22):** bila sinkron terakhir berstatus `FAILED` atau `PARTIAL`, dosen tersebut boleh disinkron ulang walaupun belum 7 hari. Bila statusnya `SUCCESS`, aturan 7 hari berlaku penuh.
- **Jeda.** 1,5 detik antar tab ke SINTA (keputusan 2026-11-22, lihat 12 nomor 8) dan jeda acak antar dosen.
- **Sumber data (keputusan 2026-11-22).** Setiap tabel data tridarma (`publikasi`, `kegiatan`, `iprs`, `buku`) punya kolom `sumber` dengan nilai `sinta` atau `manual`. Crawl menimpa nilai hanya pada baris `sumber = sinta`. Pada baris `sumber = manual`, crawl **hanya mengisi kolom yang masih kosong**: isian yang sudah ada tidak pernah ditimpa, dan baris manual tidak pernah dihapus.
- **Data manual yang kemudian ditemukan crawl (keputusan 2026-11-22).** Karena `kunci` unik, tidak mungkin ada dua baris untuk data yang sama. Bila crawl menemukan data dengan kunci yang sudah ada sebagai baris manual, baris itu **digabung menjadi satu**: kolom yang masih kosong diisi dari SINTA, dan `sumber` **tetap `manual`** (keputusan 2026-11-23, 12 nomor 21). Dengan begitu isian pengguna terlindungi di setiap crawl, bukan hanya sekali. Data SINTA tetap bisa diubah dan dihapus lewat CRUD oleh dosen yang tertaut (5.7).
  - Penerapan di loader (issue #13): `ON CONFLICT (kunci)` (`judul_hash` untuk publikasi) dengan helper `gabung()` di `crawler/app/loader.py`. Untuk `kegiatan`, `iprs`, dan `buku`: baris `sinta` memakai nilai SINTA terbaru bila ada, baris `manual` hanya diisi pada kolom yang kosong. Kosong berarti `NULL` atau teks kosong, dan untuk `kegiatan.dana_nominal` berarti 0.
  - `publikasi` memakai aturan "hanya isi yang kosong" untuk semua baris, dengan `sitasi` mengambil nilai tertinggi (`GREATEST`).
  - `iprs.status` selalu mengikuti SINTA, termasuk pada baris manual, karena pengguna tidak bisa mengubah status lewat CRUD (5.7).
  - Baris baru ditulis `sumber = 'sinta'`. Saat `ON CONFLICT`, kolom `sumber` tidak diubah, jadi baris `sinta` tetap `sinta` dan baris `manual` tetap `manual`. Crawler tidak punya perintah `DELETE`, jadi baris manual yang tidak ditemukan di SINTA tidak pernah berubah.
- **Perubahan skema dipusatkan (keputusan 2026-11-23).** Semua perubahan skema modul 7 dikerjakan dalam satu migrasi Prisma di issue pertama: hapus `kegiatan.status`, tambah kolom `sumber` di `publikasi`, `kegiatan`, `iprs`, dan `buku`, dan tambah nilai `manual` di enum `PublikasiSource`. Issue lain memakai hasil migrasi itu dan tidak mengubah skema. Migrasinya `20261123090000_modul7_sumber_status_enum` (issue #12): kolom `sumber` bertipe enum `SumberData` (`sinta`, `manual`) dengan bawaan `sinta`, sehingga baris lama otomatis `sinta` dan crawler tidak perlu menulis kolom ini. Status kegiatan lama ikut terhapus.
- **Status hanya di IPRS (keputusan 2026-11-22).** Kolom `status` hanya ada di tabel `iprs`. Tabel `kegiatan` (penelitian dan pengabdian) **tidak punya kolom status**, dan crawler tidak lagi mengambil atau menyimpan status kegiatan dari SINTA. Untuk `iprs`: baris `sumber = sinta` menyimpan status apa adanya dari SINTA dan diperbarui tiap crawl, baris `sumber = manual` berstatus `Diterima` (5.7). Status SINTA disimpan apa adanya, tanpa dipetakan: bila SINTA menulis `Granted`, yang tersimpan `Granted`, bila `Diterima`, yang tersimpan `Diterima`. Tidak ada validasi oleh Kaprodi atau peran lain untuk data modul 7.

### 5.4 Pengajaran (bidang tridarma ketiga)

Mengoleksi kinerja dosen di bidang pengajaran. Berkas berupa **link saja** (misalnya Google Drive), tidak ada upload.

- `matkul`: daftar mata kuliah (`kode` unik, `nama`, `sks`).
- `kelas`: mata kuliah yang diampu dosen pada tahun ajaran dan semester tertentu (`matkul_id`, `dosen_id`, `tahun_ajaran`, `semester` Ganjil/Genap). Unik per (`matkul_id`, `dosen_id`, `tahun_ajaran`, `semester`), sesuai keputusan 2026-11-22 (lihat 12 nomor 2).
- `kelas`: mata kuliah yang diampu dosen pada tahun ajaran dan semester tertentu (`matkul_id`, `dosen_id`, `tahun_ajaran`, `semester` Ganjil/Genap). Unik per (`matkul_id`, `dosen_id`, `tahun_ajaran`, `semester`), sesuai keputusan 2026-11-22 (lihat 12 nomor 2).
- `berkas_pengajaran`: berkas per kelas. Kolom `jenis` berupa enum: **RPS, Slide, UTS, UAS, Kuis, Presensi, Nilai, Modul**. Satu kelas boleh punya lebih dari satu berkas dengan jenis sama (misalnya dua kuis).
- Tidak ada tabel kategori berkas, dan **tidak ada kolom retensi** di berkas pengajaran.

**Hak akses pengajaran (keputusan 2026-11-22).** Bagian ini adalah pengecualian dari aturan umum di 5.6 dan 5.7. Data pengajaran tidak punya kolom `sumber`, karena seluruhnya diisi manual.

| Data                | Dosen                                                                                      | Kaprodi             | Staff Kaprodi       | Mahasiswa | Umum  |
| ------------------- | ------------------------------------------------------------------------------------------ | ------------------- | ------------------- | --------- | ----- |
| `matkul`            | lihat                                                                                      | tambah, ubah, hapus | tambah, ubah, hapus | tidak     | tidak |
| `kelas`             | tambah, ubah, hapus milik sendiri. Lihat kelas dosen lain: belum diputuskan (12 nomor 15)  | lihat               | lihat               | tidak     | tidak |
| `berkas_pengajaran` | tambah, ubah, hapus milik sendiri. Lihat berkas dosen lain: belum diputuskan (12 nomor 15) | lihat               | lihat               | tidak     | tidak |

- Kaprodi dan Staff Kaprodi **tidak** bisa menambah, mengubah, atau menghapus `kelas` maupun `berkas_pengajaran`, termasuk milik dosen lain.
- Mahasiswa dan Umum tidak punya akses sama sekali ke bagian pengajaran, walaupun mereka boleh membaca data tridarma lain di 5.6.

### 5.5 Fase berikutnya (belum dikerjakan, jangan dibangun dulu)

- Grafik profil SINTA ("Latest number of publications" per tahun dan "Article Quartile"). Bisa dihitung dari `publikasi` dan `publikasi_dosen` (filter `source = 'sinta_scopus'`), tetapi hanya akurat untuk dosen dengan 10 artikel Scopus atau kurang, karena batas SINTA publik.
- `kutipan_tahun` (sitasi per tahun dari SerpAPI) sudah dirancang tetapi tidak dipakai, karena alur sekarang hanya SINTA.

Rekap penilaian tridarma (TS, TS-1, TS-2) tidak ada di fase ini. Lihat bagian 13.

### 5.6 Hak akses Modul 7 (keputusan 2026-11-22)

Halaman baca modul 7 (`/tridharma`) **bisa dibuka tanpa login** oleh peran `Umum`. Pengguna yang ingin menambah, mengubah, atau menghapus data **wajib login** terlebih dahulu.

Tabel ini berlaku untuk data penelitian, pengabdian, publikasi, buku, dan IPRS. **Bagian pengajaran (5.4) memakai aturannya sendiri.**

| Peran              | Lihat data | Tambah data manual; ubah dan hapus data milik sendiri (manual dan SINTA) | Crawl semua dosen | Crawl satu dosen (pilih) | Crawl diri sendiri                |
| ------------------ | ---------- | ------------------------------------------------------------------------ | ----------------- | ------------------------ | --------------------------------- |
| Umum (tanpa login) | ya         | tidak (harus login)                                                      | tidak             | tidak                    | tidak                             |
| Mahasiswa          | ya         | tidak                                                                    | tidak             | tidak                    | tidak (tidak punya baris `dosen`) |
| Dosen              | ya         | ya, milik sendiri (5.7)                                                  | tidak             | tidak                    | ya, bila sudah mengisi `sinta_id` |
| Kaprodi            | ya         | ya, milik sendiri (5.7)                                                  | tidak             | tidak                    | ya, bila sudah mengisi `sinta_id` |
| Staff Kaprodi      | ya         | ya, milik sendiri (5.7)                                                  | ya                | ya                       | ya, bila sudah mengisi `sinta_id` |

- Hak akses dicek di server (`src/proxy.ts` dan handler), bukan hanya disembunyikan di UI.

### 5.7 CRUD data manual (keputusan 2026-11-22)

Sebagian data tridarma tidak ada di SINTA, jadi pengguna bisa menambahkannya sendiri.

**Cakupan.** Data manual berlaku untuk:

- `publikasi` (paper dan artikel).
- `kegiatan`, dibedakan dengan kolom `jenis` (penelitian atau pengabdian).
- `iprs`, dibedakan dengan kolom `jenis` (jenis HKI).
- `buku`.

**Siapa yang boleh.** Dosen, Kaprodi, dan Staff Kaprodi boleh menambah data manual. Alasannya, ketiga peran ini bisa saja memiliki paper. Mahasiswa dan Umum tidak boleh.

**Batasan kepemilikan.**

- Pengguna hanya boleh mengubah atau menghapus data yang terkait dengan dirinya lewat tabel penghubung (`publikasi_dosen`, `kegiatan_anggota`, `iprs_dosen`, `buku_dosen`), baik `sumber = manual` maupun `sumber = sinta`. Ini mengikuti `dosen_id`, jadi pengguna harus sudah punya baris `dosen` (sinta_id terisi). Data yang tidak tertaut ke dirinya tidak bisa diubah atau dihapus, termasuk oleh Kaprodi dan Staff Kaprodi.
- **Data SINTA boleh diubah dan dihapus (keputusan 2026-11-23).** Sebelumnya data `sumber = sinta` tidak bisa disentuh lewat CRUD. Sekarang boleh, dengan aturan hapus di bawah. Data SINTA yang diubah lewat CRUD berubah menjadi `sumber = manual`, supaya crawl berikutnya hanya mengisi kolom yang kosong dan tidak menimpa perubahan dosen (12 nomor 19, dan lihat nomor 21). Data SINTA yang dihapus boleh muncul lagi saat crawl berikutnya (12 nomor 20).
- Tidak ada ACC atau validasi data dosen lain di modul 7. Kaprodi tidak punya hak tambahan atas data dosen lain.

**Status dan validasi (keputusan 2026-11-22).** Data manual **tidak perlu divalidasi** dan tidak ada validator. Hanya `iprs` yang punya kolom `status`:

- IPRS manual: server mengisi `status = Diterima` saat dibuat. Pengguna tidak mengirim atau mengubah status lewat CRUD.
- IPRS hasil crawl: `status` disimpan apa adanya dari SINTA (misalnya `Granted` atau `Diterima`), tidak dipetakan.
- `publikasi`, `kegiatan`, dan `buku` tidak punya status. Kolom `status` lama di `kegiatan` dihapus lewat migrasi Prisma, dan front-end tidak menampilkan status untuk penelitian dan pengabdian.

**Duplikat dan penautan otomatis (keputusan 2026-11-30, mengganti keputusan 2026-11-23).** Saat menambah data manual, sistem mengecek kunci anti-dobel (5.3). Hasilnya ada tiga:

- Tidak ada yang cocok: data dibuat dan dibalas `201`.
- Cocok dengan data yang ada (`sumber = sinta` maupun `manual`) dan pengguna belum tertaut: sistem **otomatis menambah satu baris di tabel penghubung milik pengguna** (`publikasi_dosen` dengan `source = manual`, `iprs_dosen`, `buku_dosen`, atau baris di `kegiatan_anggota`), lalu membalas `200` dengan `ditautkan = true`, `id`, dan judul data itu. Tidak ada baris baru di tabel utama, dan isian form lain tidak dipakai.
  - Nama dosen (`dosen.nama`, atau nama akun bila belum sinkron) ditambahkan di **akhir** teks `publikasi.penulis`, `buku.penulis`, atau `iprs.inventor` bila belum ada. `iprs.pemegang` tidak diubah. Pemisah mengikuti teks yang ada (`;`, atau koma bila hanya koma). Pengecekan "sudah ada" mengabaikan huruf besar kecil, gelar, tanda baca, dan urutan kata, serta mengenali singkatan (`M. Iqbal Ardimansyah`, `MI Ardimansyah`) bila jumlah katanya sama dan minimal satu kata sama utuh. Nama yang katanya dihilangkan tidak dikenali, jadi bisa tertulis dua kali.
  - Untuk `kegiatan`: bila baris `kegiatan_anggota` dengan `nama_normal` pengguna sudah ada tetapi `dosen_id` NULL, isi `dosen_id`-nya. Bila belum ada, tambah baris baru; `peran` menjadi `anggota` bila kegiatan sudah punya ketua, selain itu mengikuti posisi nama pengguna di `tim`. Baris orang lain tidak diubah. Nama pengguna tetap wajib ada di `tim`. Bila tidak ada baris bernama persis, satu-satunya baris tanpa `dosen_id` yang namanya cocok sebagai singkatan (aturan singkatan di atas) dipakai; bila lebih dari satu, tidak ditebak. Crawl dan penambahan data baru tetap mencocokkan nama persis.
  - Data `sumber = sinta` yang diubah karena penambahan nama menjadi **`manual`**, supaya crawl berikutnya tidak menimpanya (12 nomor 19 dan 21). Bila nama sudah ada, data tidak diubah dan `sumber` tetap.
  - Risiko yang diterima: siapa pun yang berhak menulis bisa menautkan diri dengan memasukkan kunci yang sama (untuk publikasi cukup judul), lalu mengubah data itu.
- Pengguna sudah tertaut ke data itu, atau (kegiatan) baris bernama sama sudah milik dosen lain: tolak dengan `409` dan pesan yang menegaskan data itu sudah ada. Contoh untuk publikasi: "Paper ini sudah ada di data."

Aturan hapus (berlaku untuk data `manual` dan `sinta`, keputusan 2026-11-23): sebelum menghapus, server mengecek apakah masih ada dosen lain yang tertaut ke data itu. Bila ada, hapus hanya melepas tautan pengguna, dan data tetap ada untuk dosen lain. Bila tidak ada, baris data ikut dihapus. Contoh: dosen A menghapus paper yang juga tertaut ke dosen B. Hasilnya, semua baris `publikasi_dosen` milik A untuk paper itu (sumber apa pun) dihapus, sedangkan paper dan tautan B tetap. Untuk `kegiatan`, "tertaut" berarti baris `kegiatan_anggota` dengan `dosen_id` terisi. Melepas tautan berarti menghapus baris anggota milik pengguna, dan kegiatan ikut terhapus bila tidak ada lagi anggota dengan `dosen_id` terisi. Dengan begitu, tautan yang keliru bisa dilepas lewat hapus. Risiko yang diterima: `kunci` kegiatan (jenis, judul, tahun) bisa bentrok pada judul yang generik, sehingga dua kegiatan berbeda bisa tertaut ke satu baris. Pesan yang menyebut judul data yang ditautkan menjadi penangkalnya.

**Penulis dan peserta (keputusan 2026-11-22).**

- `publikasi.penulis`, `iprs.pemegang`, `iprs.inventor`, dan `buku.penulis` berupa **satu teks bebas**, nama dipisah `;` (misalnya `A; B; C`). Tidak ada pembagian ketua dan anggota, karena SINTA tidak membedakannya untuk data ini. Teks itu tidak diurai dan tidak dicocokkan ke dosen. Format hasil crawl campur (Garuda `;`, Google Scholar koma, IPRS dan buku koma, Scopus satu nama), jadi isinya ditampilkan apa adanya. Kepemilikan ditentukan oleh tabel penghubung, bukan oleh teks ini.
- `kegiatan` berbeda: peserta disimpan per baris di `kegiatan_anggota` dengan `peran` (`ketua` atau `anggota`), karena SINTA memberi pembeda itu. Form memakai **satu kolom `tim`**, nama dipisah `;` (misalnya `Ketua; Anggota 1; Anggota 2`). **Nama pertama menjadi `ketua`, nama kedua dan seterusnya menjadi `anggota`.** Kolom diisi awal dengan nama dosen yang login (dari `dosen.nama`) dan boleh diubah urutannya. Nama dosen yang login harus ada di daftar (dicocokkan dengan `norm_nama`), bila tidak dibalas `400` dengan pesan "Nama kamu harus ada di daftar tim". Nama yang sama dua kali digabung menjadi satu baris (primary key `kegiatan_anggota` adalah `kegiatan_id` dan `nama_normal`), dan posisi paling awal yang dipakai. Tiap nama dinormalisasi dengan fungsi yang sama dengan crawler (`norm_nama`), lalu dicocokkan ke `dosen.nama_normal` hanya bila cocok tepat satu, seperti di 5.3. Pengguna yang belum pernah sinkron (nama di baris `dosen` masih kosong) ditolak sampai sinkron dulu, supaya nama di baris manual sama dengan nama SINTA. `tim` hanya field di body request. Skema `kegiatan_anggota` tidak berubah (satu baris per orang dengan `nama`, `nama_normal`, `peran`, `dosen_id`), jadi hasil isian manual dan hasil crawl tersimpan dalam bentuk yang sama.

**Catatan respons.** Pesan galat memakai kunci `message` (6.7).

**Isian publikasi manual (keputusan 2026-11-23).** `judul`, `tahun`, `penulis` (satu teks, dipisah `;`), `jurnal`, `jenis`, `penerbit`, `doi`, `link`, dan `sitasi` (bawaan 0). `kuartil` dan `akreditasi` **sama-sama opsional dan boleh terisi sekaligus**: dosen mengisi yang berlaku untuk jurnalnya dan mengosongkan sisanya. Nilainya mengikuti nilai hasil crawl. Dua kolom ini hanya informasi dan belum dipakai untuk penilaian, karena rekap penilaian tridarma ditunda (bagian 13).

**Nilai `source` data manual.** Baris `publikasi_dosen` untuk data manual memakai `source = manual`, dan `urutan_penulis`, `total_penulis` dikosongkan. Enum `PublikasiSource` perlu nilai `manual` di migrasi Prisma.

**Penerapan CRUD kegiatan (issue #19).** Route di `src/app/api/tridarma/kegiatan/` (satu file dengan `GET` dari 5.9), validasi dan pemecahan `tim` di `src/lib/kegiatan.ts` (fungsi murni), dan operasi database di `src/lib/kegiatan-tulis.ts`. Hak akses lewat `requireTridarmaWriter` (Dosen, Kaprodi, Staff Kaprodi, dengan baris `dosen`). Hasil tulis memakai bentuk item yang sama dengan `GET` (5.9), tanpa `kunci`.

- **Tambah.** Wajib: `jenis` (`penelitian` atau `pengabdian`), `judul` (3 sampai 1000 karakter, minimal 2 huruf), `tahun` (1000 sampai 9999), dan `tim`. Opsional: `skema` (maksimal 255), `dana_nominal` (angka atau teks angka, 0 sampai 999999999999999, maksimal 2 desimal, kosong berarti 0), `sumber_dana` (maksimal 100). Alias camelCase `danaNominal` dan `sumberDana` juga diterima. `status` dibalas `400` "Kegiatan tidak memiliki field status." Field `peran_saya`, `ketua`, dan `anggota_lain` tidak ada dan diabaikan. `sumber = manual`, kunci dari `kunciKegiatan(jenis, judul, tahun)`. Dibalas `201`.
- **`tim`.** Teks, nama dipisah `;`, maksimal 50 nama dan 200 karakter per nama, tiap nama minimal 2 huruf. Nama pertama ketua, sisanya anggota. Nama kembar (setelah `normNama`, jadi gelar dan huruf besar kecil tidak membedakan) digabung dengan posisi paling awal. Tiap `nama_normal` dicocokkan ke `dosen.nama_normal` hanya bila tepat satu dosen, selain itu `dosen_id` kosong. Baris milik pengguna selalu diberi `dosen_id` pengguna.
- **Prasyarat pengguna.** Nama dosen dibaca dari `dosen.nama_normal` (atau dihitung dari `dosen.nama`). Bila kosong (belum pernah sinkron): `400` minta sinkron dulu. Nama pengguna tidak ada di `tim`: `400` "Nama kamu harus ada di daftar tim." Berlaku juga saat `PATCH` mengirim `tim`.
- **Duplikat.** Mengikuti aturan penautan otomatis di atas (berlaku juga untuk kegiatan `sinta`): pengguna belum tertaut mendapat `200` dengan `data.ditautkan = true`, `id`, dan `judul`. Pengguna yang sudah tertaut, atau baris bernama sama yang sudah milik dosen lain: `409` "Kegiatan ini sudah ada di data."
- **Ubah.** Hanya field yang dikirim berubah, minimal satu. Data yang tidak tertaut ke pengguna (tidak ada baris anggota dengan `dosen_id` pengguna): `403`, termasuk untuk Kaprodi dan Staff Kaprodi. Setiap perubahan berhasil menjadikan `sumber = manual`, juga bila yang diubah hanya `tim`. Kunci dihitung ulang dari nilai baru, bentrok dengan kegiatan lain: `409`.
- **Ubah `tim`.** Nama baru ditambahkan, nama lama yang ada di tim diperbarui (nama, peran mengikuti posisi), dan nama tanpa `dosen_id` yang dikeluarkan dari tim dihapus. Baris dosen terdaftar lain (`dosen_id` terisi) tidak pernah dihapus lewat `PATCH`. Bila dosen lain itu tadinya ketua dan dikeluarkan dari tim, perannya turun menjadi anggota supaya tidak ada dua ketua. `dosen_id` yang sudah terisi tidak diubah. Nama di baris yang sudah tertaut ke pengguna juga diterima sebagai namanya di `tim`, dan baris lama miliknya dihapus bila namanya diganti. Semua perubahan satu transaksi.
- **Hapus.** Baris anggota milik pengguna dihapus. Kegiatan ikut terhapus hanya bila tidak ada lagi anggota dengan `dosen_id` terisi (nama tanpa `dosen_id` tidak dihitung). Respons `200` dengan `data.data_dihapus`: `true` bila kegiatan terhapus, `false` bila hanya tautan pengguna yang dilepas. Satu transaksi.
- **Log aktivitas.** `modul = 7`, `objek = kegiatan`, `aksi` tambah, ubah, atau hapus, `detail` berisi judul. Penautan otomatis dicatat sebagai `tambah`.

### 5.8 Hak akses di luar pengajaran (ringkasan)

Ringkasan untuk pengecekan cepat, sumber utama tetap 5.6 dan 5.7.

- Lihat: semua peran yang login, dan Umum untuk halaman `/tridharma`.
- Tambah manual: Dosen, Kaprodi, Staff Kaprodi, untuk data milik sendiri. Menambah data yang sudah ada (SINTA atau manual) otomatis menautkannya ke pengguna (5.7).
- Baca per dosen: data tiap dosen dibaca lewat endpoint daftar (publikasi, kegiatan, IPRS, buku) dengan filter `dosen_id`, melalui tabel penghubung, sehingga data SINTA dan manual muncul bersama. Profil dosen beserta skor dan metrik dibaca lewat endpoint profil. Terbuka untuk semua peran.
- Crawl: sesuai 8.1.
- Tidak ada validasi oleh Kaprodi untuk data modul 7. Validasi Kaprodi hanya ada di modul 4 (arsip).

### 5.9 Endpoint baca data tridarma (keputusan 2026-11-23)

Semua `GET`, terbuka untuk semua peran termasuk Umum tanpa login. Server tidak memilih dosen bawaan.

| Endpoint                           | Keterangan                                                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/tridarma/dosen`          | Daftar dosen (nama, afiliasi, departemen, `sync_status`, `last_synced_at`), dipakai untuk dropdown filter.                   |
| `GET /api/tridarma/dosen/[id]`     | Profil satu dosen beserta skor SINTA dan metrik.                                                                             |
| `GET /api/tridarma/publikasi`      | Parameter `dosen_id`, `tahun`, `q` (judul), `page`, `pageSize`.                                                              |
| `GET /api/tridarma/publikasi/[id]` | Detail satu publikasi.                                                                                                       |
| `GET /api/tridarma/kegiatan`       | Parameter sama, ditambah `jenis` (`penelitian` atau `pengabdian`). Respons memuat peserta dengan `peran`.                    |
| `GET /api/tridarma/kegiatan/[id]`  | Detail satu kegiatan.                                                                                                        |
| `GET /api/tridarma/iprs`           | Parameter sama dengan publikasi. Di tampilan diberi label "HKI".                                                             |
| `GET /api/tridarma/iprs/[id]`      | Detail satu IPRS.                                                                                                            |
| `GET /api/tridarma/buku`           | Parameter sama dengan publikasi.                                                                                             |
| `GET /api/tridarma/buku/[id]`      | Detail satu buku.                                                                                                            |
| `GET /api/tridarma/opsi`           | Pilihan dropdown filter. Parameter `untuk` (wajib: `publikasi`, `kegiatan`, `iprs`, `buku`), `dosen_id`, `jenis` (kegiatan). |

- **ID dosen lewat query `dosen_id`, bukan bagian path.** `/publikasi/[id_dosen]` akan bentrok dengan `/publikasi/[id]` (sama-sama satu segmen dinamis). Filter lain (`tahun`, `q`, `page`) juga lewat query, jadi semua saringan ada di satu tempat.
- Filter `dosen_id` bekerja lewat tabel penghubung (`publikasi_dosen`, `kegiatan_anggota`, `iprs_dosen`, `buku_dosen`), jadi data SINTA dan data manual muncul bersama. Tanpa `dosen_id`, server mengembalikan semua data. Paper yang ditulis dua dosen muncul untuk keduanya (satu baris, dua tautan).
- `kegiatan` satu route dengan `jenis`, karena `penelitian` dan `pengabdian` satu tabel. Tidak ada `/kegiatan/penelitian/...` terpisah. Nama endpoint dan tabel tetap `iprs`, bukan `hki`.
- Setiap item memuat `sumber` dan `bisa_diubah` (benar bila pengguna login dan item terhubung ke dosen milik pengguna, apa pun sumbernya). `iprs` memuat `status`, `kegiatan` tidak.
- Tulis (tambah, ubah, hapus) memakai route koleksi yang sama: `POST /api/tridarma/<jenis>`, `PATCH` dan `DELETE /api/tridarma/<jenis>/[id]` (5.7).
- Pengajaran tidak termasuk di sini (5.4 dan keputusan terbuka 15).

**Penerapan (issue #17).** Route di `src/app/api/tridarma/**`, logika di `src/lib/tridarma-baca.ts` (parameter, pagination, `bisa_diubah`) dan `src/lib/tridarma-data.ts` (query dan bentuk respons). Tidak ada perubahan skema, `src/proxy.ts`, maupun `src/lib/rbac.ts`: rute baca modul 7 sudah terbuka untuk Umum di lapisan proxy (5.6). Respons mengikuti konvensi 6.7 (`{ items, pagination }`, detail `{ data }`, galat `{ message }`) dan memakai `Cache-Control: no-store`, karena `bisa_diubah` bergantung pada sesi.

| Parameter          | Berlaku untuk                   | Aturan                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dosen_id`         | publikasi, kegiatan, iprs, buku | Bilangan bulat positif. Memfilter lewat tabel penghubung tanpa menyaring `sumber`. Tanpa parameter ini, semua data dikembalikan. Dosen yang tidak ada menghasilkan daftar kosong, bukan 404.                                                                                                                                                  |
| `jenis`            | kegiatan                        | `penelitian` atau `pengabdian` (huruf besar kecil tidak dibedakan). Tanpa parameter, keduanya muncul.                                                                                                                                                                                                                                         |
| `jenis`            | iprs                            | Jenis HKI (teks bebas, misalnya `Hak Cipta`). Cocok persis, tanpa membedakan huruf besar kecil. Arti `jenis` berbeda per endpoint.                                                                                                                                                                                                            |
| `akreditasi`       | publikasi                       | Pilihan tetap `Q1` sampai `Q4` dan `SINTA 1` sampai `SINTA 6`. `Q1` sampai `Q4` membaca kolom `kuartil` (cocok persis). `SINTA n` membaca kolom `akreditasi` dan menerima tiga bentuk tulisan (`Sinta 2`, `Sinta2`, `S2`), tanpa membedakan huruf besar kecil. Teks lain (misalnya `Q5`) tetap diterima dan dicocokkan persis ke kedua kolom. |
| `sumber_artikel`   | publikasi                       | Nilai `publikasi_dosen.source`: `scopus`, `garuda`, `googlescholar`, `rama`, atau `manual` (awalan `sinta_` boleh ditulis, alias parameter: `sumber`). Bersama `dosen_id` artinya tertaut ke dosen itu lewat sumber itu. Nilai lain dibalas `400`. Beda dengan `sumber` di respons (`sinta` atau `manual`, asal baris).                       |
| `skema`            | kegiatan                        | Cocok persis dengan nilai `skema`, tanpa membedakan huruf besar kecil.                                                                                                                                                                                                                                                                        |
| `status`           | iprs                            | Cocok persis dengan nilai `status` (misalnya `Granted` atau `Diterima`), tanpa membedakan huruf besar kecil.                                                                                                                                                                                                                                  |
| `kategori`         | buku                            | Cocok persis dengan nilai `kategori`, tanpa membedakan huruf besar kecil.                                                                                                                                                                                                                                                                     |
| `tahun`            | publikasi, kegiatan, iprs, buku | Bilangan bulat 1000 sampai 9999.                                                                                                                                                                                                                                                                                                              |
| `q`                | semua daftar                    | Pencarian judul (untuk dosen: nama) tanpa membedakan huruf besar kecil, maksimal 200 karakter.                                                                                                                                                                                                                                                |
| `page`, `pageSize` | semua daftar                    | Bawaan 1 dan 10, `pageSize` maksimal 50. Daftar dosen: bawaan 100, maksimal 200. Nilai `page` yang tidak valid menjadi 1.                                                                                                                                                                                                                     |

Filter khusus satu endpoint (`akreditasi`, `sumber_artikel`, `skema`, `status`, `kategori`, dan `jenis`) diabaikan di endpoint lain. Filter teks bebas maksimal 255 karakter. `skema`, `status`, `jenis`, dan `kategori` cocok persis dengan nilai yang tampil di item, jadi pilihannya diambil dari data lewat endpoint opsi di bawah.

**Pilihan filter (`GET /api/tridarma/opsi`).** Dropdown di front-end berupa combobox yang bisa diketik, sehingga endpoint ini mengirim daftar pilihan lengkap dan penyaringan saat mengetik dilakukan di klien. Terbuka untuk semua peran. Respons `{ "data": { "<field>": [{ "value", "label" }] } }`, dengan `value` selalu teks yang langsung dipakai sebagai nilai parameter filter.

| `untuk`     | Field respons                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------- |
| `publikasi` | `tahun` (data), `akreditasi` (tetap), `sumber_artikel` (tetap)                                 |
| `kegiatan`  | `tahun`, `skema` (data). `jenis=penelitian` atau `pengabdian` membatasi pilihan ke satu jenis. |
| `iprs`      | `tahun`, `status`, `jenis` (data)                                                              |
| `buku`      | `tahun`, `kategori` (data)                                                                     |

- `akreditasi` tetap (keputusan 2026-11-24): `Q1`, `Q2`, `Q3`, `Q4`, `SINTA 1` sampai `SINTA 6`, tidak dibaca dari database. `sumber_artikel` tetap: `scopus`, `garuda`, `googlescholar`, `rama`, `manual` (label Scopus, Garuda, Google Scholar, RAMA, Manual).
- Pilihan dari data: nilai unik, spasi dirapikan, nilai kosong dibuang, dan tulisan yang hanya beda huruf besar kecil digabung. `tahun` terbaru dulu, teks diurutkan A sampai Z. Maksimal 500 nilai per field.
- `dosen_id` (opsional) membatasi pilihan ke data satu dosen lewat tabel penghubung, jadi dropdown tidak menampilkan nilai yang tidak ada di data dosen itu. Daftar tetap (`akreditasi`, `sumber_artikel`) tidak berubah.
- `untuk` kosong atau tidak dikenal, dan `dosen_id` atau `jenis` yang tidak valid, dibalas `400`.

Parameter yang tidak valid dibalas `400`. Id di path yang bukan bilangan bulat positif dibalas `400`, id yang tidak ada `404`. Urutan daftar: tahun terbaru dulu, tahun kosong di akhir, lalu id terbaru. Daftar dosen: nama A sampai Z, nama kosong di akhir.

Bentuk item (semua memuat `sumber` dan `bisa_diubah`):

- `publikasi`: kolom publikasi, `dosen` (`[{ id, nama }]` unik), `sumber_artikel` (nilai `publikasi_dosen.source` yang tertaut, misalnya `sinta_scopus`, `sinta_garuda`, `manual`). Detail menambah `tautan` (per baris `publikasi_dosen`: `dosen_id`, `source`, `urutan_penulis`, `total_penulis`, `sitasi_sumber`, `link_sumber`). Kolom `judul_hash` tidak ikut.
- `kegiatan`: kolom kegiatan tanpa `status` dan tanpa `kunci`, `dana_nominal` sebagai angka, dan `peserta` (`[{ nama, peran, dosen_id }]`, ketua lebih dulu, `dosen_id` bisa `null` untuk peserta yang bukan dosen terdaftar).
- `iprs`: kolom IPRS termasuk `status`, `dosen`. `kunci` tidak ikut.
- `buku`: kolom buku, `dosen`. `kunci` tidak ikut.
- `dosen` (daftar): `id`, `sinta_id`, `nama`, `afiliasi`, `departemen`, `sync_status`, `last_synced_at`. Detail menambah `skor` (`[{ label, nilai }]`, nilai sebagai angka) dan `metrik` (`[{ label, scopus, gscholar, wos }]`). `user_id` (sub SSO) tidak pernah ikut.

`bisa_diubah` benar bila sesi ada, perannya boleh mengubah data milik sendiri (Dosen, Kaprodi, Staff Kaprodi), dan `dosen_id` di sesi termasuk dosen yang tertaut ke item lewat tabel penghubung. Untuk `kegiatan`, hanya baris `kegiatan_anggota` dengan `dosen_id` terisi yang dihitung. Sumber `sinta` dan `manual` diperlakukan sama. Nilai ini membaca `dosen_id` dari sesi (cookie `app_session`), jadi ikut berubah saat sesi diperbarui setelah `sinta_id` diisi.

## 6. Modul 4: Arsip Prodi (Ruang Arsip Digital)

Web untuk mengelola arsip surat dan dokumen. Menu: Dashboard, Input Arsip (Staff Kaprodi), Daftar Arsip, Validasi Arsip (Kaprodi), Kategori, Log Aktivitas, Profil Saya, Logout. Halaman Users dihapus dari desain.

### 6.1 Hak akses Modul 4

| Peran         | Dashboard | Daftar Arsip | Kategori | Validasi Arsip | Log Aktivitas | Tulis                                  |
| ------------- | --------- | ------------ | -------- | -------------- | ------------- | -------------------------------------- |
| Staff Kaprodi | ya        | ya           | ya       | tidak          | ya            | tambah, ubah, hapus arsip dan kategori |
| Kaprodi       | ya        | ya           | ya       | ya             | ya            | hanya validasi arsip                   |
| Dosen         | ya        | ya           | tidak    | tidak          | tidak         | tidak ada                              |
| Mahasiswa     | tidak     | tidak        | tidak    | tidak          | tidak         | tidak ada akses ke modul arsip         |

Dosen boleh melihat Dashboard (diputuskan 2026-11-21, bagian 12 nomor 13).

- Kaprodi hanya satu orang.
- Hak tulis dicek di server, bukan hanya disembunyikan di UI.

### 6.2 Kategori

- `kategori`: `kode` unik (contoh KEU, maksimal 5 karakter huruf kapital), `nama`, `retensi_aktif_tahun`, `retensi_inaktif_tahun`, `keterangan`. Tidak ada ikon.
- Form tambah dan edit memakai field yang sama. Edit dilakukan lewat klik baris di front-end.
- Hapus hanya bisa dilakukan kalau kategori tidak dipakai arsip (`ON DELETE RESTRICT`). Bila masih dipakai, API membalas 409.
- Kode hanya huruf A-Z (tanpa angka dan tanda baca). Huruf kecil yang dikirim diubah menjadi kapital, dan keunikan dicek tanpa membedakan huruf besar kecil.
- `retensi_aktif_tahun` dan `retensi_inaktif_tahun` wajib bilangan bulat minimal 1 (maksimal 32767).
- Daftar kategori memuat `jumlah_arsip` per kategori, bisa dicari lewat kode atau nama (tanpa membedakan huruf besar kecil), difilter masa retensi, dan dibagi 6 baris per halaman.
- Data awal: ADM Arsip Administrasi (2/3), HRD Arsip HRD (2/5), KEU Arsip Keuangan (2/8), OPS Arsip Operasional (2/3), PRG Arsip Program (2/3), RND Arsip RnD (3/5), SLS Arsip Sales (2/3), TI Arsip Teknologi Informasi (2/3). Angka dalam kurung adalah retensi aktif/inaktif (tahun).

### 6.3 Arsip

- Berkas **tidak diupload**, hanya disimpan sebagai link (`link_berkas`).
- `arsip`:
  - `nomor_arsip`: wajib, diisi manual, unik.
  - `nomor_surat`: wajib.
  - `judul`, `kategori_id`, `tanggal_arsip` (tanggal saja, tanpa jam), `pencipta_unit`, `keterangan`, `link_berkas`.
  - `pencipta_unit`: diisi otomatis dengan nama akun yang membuat arsip (klaim `name` dari sesi SSO). Nilai yang dikirim klien diabaikan, baik saat tambah maupun ubah.
  - `retensi_aktif_tahun` dan `retensi_inaktif_tahun`: salinan dari kategori saat dibuat, boleh diubah. Bila diisi sendiri, nilainya bilangan bulat 0 sampai 32767 (0 berarti fase itu langsung berakhir di hari arsip).
  - `link_berkas` wajib berupa URL `http://` atau `https://` yang valid.
  - `status_validasi`: Pending, Diterima, atau Ditolak.
  - `catatan_validasi`: wajib diisi saat Ditolak.
  - `dibuat_oleh` (`sub` SSO), `created_at`, `updated_at`.
- **Alur validasi:**
  1. Arsip yang dibuat Staff Kaprodi otomatis berstatus Pending.
  2. Kaprodi menyetujui (Diterima) atau menolak (Ditolak, dengan catatan).
  3. Setiap perubahan isi arsip, termasuk arsip yang Ditolak, mengembalikan status ke Pending dan mengosongkan `catatan_validasi`. Reset ini terjadi pada setiap permintaan ubah yang berhasil, walaupun nilai yang dikirim sama dengan sebelumnya.
- **Halaman Validasi Arsip** terpisah, khusus Kaprodi, dengan tab Pending, Diterima, dan Ditolak.
- **Status retensi** dihitung saat dibaca, tidak disimpan. Ada tiga nilai:
  - Aktif: sebelum habis retensi aktif.
  - Inaktif: sudah habis retensi aktif, belum habis retensi inaktif.
  - Dimusnahkan: sudah habis keduanya.
- **Hapus arsip** hanya bisa dilakukan kalau status retensinya Dimusnahkan. Hapus permanen. Bila belum Dimusnahkan, API membalas 409 dengan menyebut status retensi saat ini.
- **Tanggal** pada JSON (`tanggal_arsip`, `tanggal_habis_aktif`, `tanggal_habis_inaktif`) dikirim sebagai ISO UTC (`YYYY-MM-DDT00:00:00.000Z`). Front-end menampilkan bagian tanggalnya saja. Pengecualian: Dashboard mengirim `tanggal_arsip` langsung sebagai `YYYY-MM-DD`. Status retensi dihitung dengan tanggal UTC, sama dengan `v_arsip`.
- **Daftar dan detail.** Daftar membaca dari view `v_arsip` dan tidak memuat status retensi maupun status validasi. Detail memuat `status_retensi`, `tanggal_habis_aktif`, `tanggal_habis_inaktif`, `status_validasi`, dan `catatan_validasi`.
- **Dashboard** menampilkan total arsip yang status retensinya Aktif, dan lima arsip terbaru. Badge Masuk/Keluar dan field pengirim dihapus.
  - `totalArsip`: jumlah arsip berstatus retensi Aktif (dibaca dari `v_arsip`), tidak terpengaruh pencarian.
  - `aktivitasTerbaru`: arsip diurutkan dari `created_at` terbaru, 5 per halaman. Isinya nomor arsip, judul, kategori (kode dan nama), nomor surat, dan tanggal arsip tanpa jam. Bisa dicari lewat judul, nomor surat, atau nomor arsip, dan memuat `pagination.total` untuk teks "Menampilkan X dari Y".
- **Daftar Arsip**: pencarian (judul, nomor surat, dan nomor arsip, tanpa membedakan huruf besar kecil), filter kategori, filter tahun, reset filter, tombol tambah arsip, dan tabel dengan kolom nomor arsip, judul, kategori, masa retensi (aktif dan inaktif), serta aksi detail dan hapus. Paginasi: bawaan 10 baris, maksimal 50 per halaman.

### 6.4 Log aktivitas

- `log_aktivitas`: `user_id` (`sub` SSO), `user_nama` (salinan nama, supaya log tetap terbaca bila user dihapus di SSO), `modul` (`4`, `7`, atau `auth`), `aksi` (tambah, ubah, hapus, validasi, sinkron, login, login_gagal), `objek` (arsip, kategori, dosen, sso, buku, atau kegiatan), `detail` (teks yang berisi pengenal, misalnya nomor arsip atau judul, serta alasan gagal login), `created_at`.
- Tidak ada `objek_id` dan `ip_address`.
- Yang dicatat: tambah, ubah, hapus, dan validasi arsip; perubahan kategori; sinkron dosen (modul 7); login sukses dan gagal (modul auth).
- Yang boleh melihat: Staff Kaprodi dan Kaprodi. Peran lain mendapat 403. Log hanya bisa dibaca lewat API, tidak bisa ditambah, diubah, atau dihapus dari luar.
- Daftar log (`GET /api/log-aktivitas`) diurutkan dari yang terbaru, 10 per halaman (maksimal 50). Filter: `modul` (`4`, `7`, `auth`), `aksi`, `objek`, serta rentang tanggal `dari` dan `sampai` (format `YYYY-MM-DD`, keduanya inklusif). Batas hari pada filter tanggal memakai WIB, karena `created_at` adalah waktu kejadian. Nilai filter yang tidak dikenal dibalas 400.

### 6.5 Profil Saya

- Data dari sesi SSO, ditambah `sinta_id` dari tabel `dosen` bila role-nya memakainya.
- Mahasiswa tidak punya baris `dosen`, jadi tidak ada `sinta_id`.
- `PUT /api/profil` menambah atau mengganti `sinta_id` milik sendiri (5.1).
- Endpoint `GET /api/profil`, untuk semua peran yang sudah login (tanpa login `401`). Respons `200 { "data": { sub, nama, email, nip, role, sinta_id } }` dengan `Cache-Control: no-store`. `sinta_id` dicari lewat `user_id = sub` (bukan `dosen_id` di sesi), hanya untuk Dosen, Kaprodi, dan Staff Kaprodi, dan bernilai `null` bila tidak ada baris atau belum terisi. Penerapan di `src/app/api/profil/route.ts`.

### 6.6 Aturan umum

- Modul 4 **tidak punya tabel user**. Data user diambil dari sesi SSO.
- Retensi disalin ke arsip saat dibuat, supaya perubahan kategori tidak mengubah arsip lama.
- Kategori yang masih dipakai arsip tidak bisa dihapus.

### 6.7 Endpoint Modul 4 (kondisi saat ini)

Hak akses dicek dua lapis: di `src/proxy.ts` (per rute dan method) dan di handler (`getArsipPermissions`). `Admin` diperlakukan sama dengan Staff Kaprodi (lihat bagian 4). Kategori berada di `/api/arsip/kategori` dan memakai `PATCH` untuk ubah.

| Method dan path                   | Peran                         | Keterangan                                                                                                                                                             |
| --------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/arsip/kategori`         | Staff Kaprodi, Kaprodi        | Parameter `search`, `retensi`, `page`. Memuat `jumlah_arsip`.                                                                                                          |
| `POST /api/arsip/kategori`        | Staff Kaprodi                 | 201. 409 bila kode sudah dipakai.                                                                                                                                      |
| `PATCH /api/arsip/kategori/[id]`  | Staff Kaprodi                 | Hanya field yang dikirim. 404 bila tidak ada, 409 bila kode dipakai kategori lain.                                                                                     |
| `DELETE /api/arsip/kategori/[id]` | Staff Kaprodi                 | 409 bila masih dipakai arsip.                                                                                                                                          |
| `GET /api/arsip`                  | Staff Kaprodi, Kaprodi, Dosen | Parameter `search`, `kategori` atau `kategoriId`, `tahun`, `page`, `pageSize`.                                                                                         |
| `GET /api/arsip/[id]`             | Staff Kaprodi, Kaprodi, Dosen | Detail dengan status retensi dan validasi.                                                                                                                             |
| `POST /api/arsip`                 | Staff Kaprodi                 | 201. Status Pending, retensi disalin dari kategori bila tidak diisi, `pencipta_unit` dari nama akun. 409 bila nomor arsip sudah dipakai.                               |
| `PATCH /api/arsip/[id]`           | Staff Kaprodi                 | Hanya field yang dikirim. Status kembali ke Pending. 409 bila nomor arsip dipakai arsip lain.                                                                          |
| `DELETE /api/arsip/[id]`          | Staff Kaprodi                 | Hanya bila status retensi Dimusnahkan, selain itu 409.                                                                                                                 |
| `GET /api/dashboard`              | Staff Kaprodi, Kaprodi, Dosen | Parameter `search`, `page`, `pageSize` (bawaan 5). Respons `{ totalArsip, aktivitasTerbaru: { items, pagination } }`.                                                  |
| `GET /api/arsip/validasi`         | Kaprodi                       | Daftar untuk halaman Validasi. Parameter `status` (`Pending`, `Diterima`, `Ditolak`), `search`, `kategori`, `tahun`, `page`, `pageSize`.                               |
| `PATCH /api/arsip/[id]/validasi`  | Kaprodi                       | Body `{ "status_validasi": "Diterima" \| "Ditolak", "catatan_validasi": "..." }`. Catatan wajib saat Ditolak. Arsip yang sudah divalidasi tetap bisa divalidasi ulang. |
| `GET /api/log-aktivitas`          | Staff Kaprodi, Kaprodi        | Parameter `modul`, `aksi`, `objek`, `dari`, `sampai`, `page`, `pageSize`. Lihat 6.4.                                                                                   |

Mahasiswa dan Umum tidak punya akses ke semua rute di atas. Setiap penambahan, perubahan, dan penghapusan tercatat di `log_aktivitas` (`modul = 4`).

**Konvensi respons.** Semua galat JSON memakai satu kunci: `{ "message": "..." }`, termasuk 401 dan 403 dari `proxy.ts`. Respons sukses tulis berbentuk `{ "message": "...", "data": { ... } }`, daftar berbentuk `{ "items": [...], "pagination": { "page", "pageSize", "total", "totalPages" } }`, dan detail berbentuk `{ "data": { ... } }`. Rute baru mengikuti konvensi ini.

## 7. Model data

**Modul 7:** `dosen`, `sinta_skor` (PK dosen_id+label), `sinta_metrik` (PK dosen_id+label; kolom scopus, gscholar, wos), `crawl_log`, `publikasi`, `publikasi_dosen` (PK publikasi_id+dosen_id+source), `kegiatan` (kolom `jenis`: penelitian atau pengabdian, tanpa kolom status), `kegiatan_anggota` (PK kegiatan_id+nama_normal, `dosen_id` boleh NULL), `iprs` (kolom `jenis` dan `status`), `iprs_dosen`, `buku`, `buku_dosen`, `matkul`, `kelas`, `berkas_pengajaran`. Tabel `publikasi`, `kegiatan`, `iprs`, dan `buku` punya kolom `sumber` (`sinta` atau `manual`), sesuai 5.3.
**Modul 7:** `dosen`, `sinta_skor` (PK dosen_id+label), `sinta_metrik` (PK dosen_id+label; kolom scopus, gscholar, wos), `crawl_log`, `publikasi`, `publikasi_dosen` (PK publikasi_id+dosen_id+source), `kegiatan` (kolom `jenis`: penelitian atau pengabdian, tanpa kolom status), `kegiatan_anggota` (PK kegiatan_id+nama_normal, `dosen_id` boleh NULL), `iprs` (kolom `jenis` dan `status`), `iprs_dosen`, `buku`, `buku_dosen`, `matkul`, `kelas`, `berkas_pengajaran`. Tabel `publikasi`, `kegiatan`, `iprs`, dan `buku` punya kolom `sumber` (`sinta` atau `manual`), sesuai 5.3.

**Modul 4:** `kategori`, `arsip`, `log_aktivitas`, view `v_arsip`.

Aturan relasi: relasi antar tabel dalam database memakai foreign key (cascade untuk tabel penghubung dosen; `kegiatan_anggota.dosen_id` menjadi NULL bila dosen dihapus; `arsip.kategori_id` RESTRICT). Kolom `user_id`, `dibuat_oleh`, dan `log_aktivitas.user_id` bertipe `CHAR(36)` atau UUID **tanpa FK**.

## 8. Layanan crawler (Python)

Layanan FastAPI kecil di `crawler/`, di-deploy sebagai **Render Web Service paket gratis**, dipanggil dari route handler Next.js (di Vercel) lewat HTTP.

Sifat layanan:

- **On-demand.** Tidak ada cron job dan tidak ada monitor uptime eksternal. Sinkron hanya dipicu manual oleh user, dan data SINTA jarang berubah. Ping warm-up di 8.2 bukan monitor: ia hanya dikirim saat user membuka halaman sinkron modul 7.
- Paket gratis Render tidur setelah 15 menit tanpa request masuk, dan bangun sekitar satu menit. Sinkron pertama setelah lama tidak dipakai akan terasa lambat. Ini diterima.
- Kuota gratis Render: 750 jam per bulan per workspace, dibagi untuk semua Web Service gratis di workspace itu. Cek ulang angka ini di dokumentasi Render sebelum deploy.
- Sinkron 8 dosen memakan sekitar 3–6 menit (15–40 detik per dosen). Karena itu crawling berjalan di background, tidak di dalam request.

Alur sinkron:

1. Saat halaman tombol sinkron modul 7 dibuka, frontend memanggil route Next.js `GET /api/crawler/health` yang meneruskan `GET /health` ke layanan Python (lihat 8.2). Tombol dinonaktifkan dan muncul indikator "Server sedang bersiap..." sampai layanan membalas `200 OK`.
2. User menekan tombol. Route handler Next.js memeriksa sesi dan hak (8.1), lalu menerapkan aturan 7 hari dengan pengecualian FAILED/PARTIAL (5.3). Dosen yang masih dalam 7 hari dan statusnya `SUCCESS` dilewati.
3. Route handler mengubah status secara atomik: `updateMany` dengan kondisi `sync_status != IN_PROGRESS`. Bila tidak ada baris berubah, tolak dengan pesan "sedang berjalan".
4. Route handler memanggil `POST {CRAWLER_URL}/sync` dengan body `{ "sinta_id": "..." }` (kosong untuk semua dosen yang lolos aturan 7 hari) dan header `X-Internal-Key`, lalu membalas `202 Accepted` tanpa menunggu.
5. Layanan Python menjalankan crawl di background dan **menulis langsung ke database** memakai logika upsert. Progres dan status akhir disimpan di database, bukan di memori, supaya tetap terbaca walau layanan restart. Status akhir `SUCCESS`, `PARTIAL`, atau `FAILED`.
6. Frontend memeriksa `sync_status` lewat route Next.js secara berkala (misalnya tiap 5–10 detik) sampai status tidak lagi `IN_PROGRESS`. Polling ini juga membuat layanan tetap terjaga selama sinkron berjalan.

Aturan:

- Crawling **tidak boleh dijalankan di dalam request**.
- Layanan Python **tidak boleh publik**. Wajib header rahasia `X-Internal-Key` (nilai di `INTERNAL_KEY`).
- Browser **tidak boleh memanggil layanan Python langsung**. Semua lewat route Next.js, supaya `INTERNAL_KEY` tidak pernah sampai ke klien.
- Hanya satu crawl berjalan pada satu waktu. Permintaan lain yang masuk saat crawl berjalan, baik untuk satu dosen maupun semua dosen dan dari peran apa pun, **ditolak dengan pesan "sedang berjalan" dan tidak diantrekan** (keputusan 2026-11-22, lihat 12 nomor 9–10).
- Crawl menimpa nilai hanya pada baris `sumber = sinta`. Baris `sumber = manual` hanya diisi pada kolom yang kosong, tetap `manual`, dan tidak pernah dihapus oleh crawl (5.3, 5.7).
- Sisa `IN_PROGRESS` yang sudah lama ditandai `FAILED` saat layanan menyala. Jangan dijalankan di setiap request.
- Layanan Python hanya meng-UPDATE baris `dosen` yang sudah ada (dibuat oleh Next.js saat dosen atau staff kaprodi mengisi `sinta_id`). Ia tidak membuat baris `dosen`.
- Layanan Python memakai `DATABASE_URL` berupa URL pooled.
- Setiap sinkron dicatat di `log_aktivitas` dengan `modul = 7`, termasuk pemicu, `sinta_id` (atau semua dosen), dan status akhir.

Endpoint layanan: `GET /health`, `POST /sync` (rincian di 8.3).

Variabel lingkungan:

- Next.js (Vercel): `CRAWLER_URL` (alamat layanan Render), `INTERNAL_KEY`. Keduanya harus diisi juga di environment Vercel.
- Layanan Python (Render): `INTERNAL_KEY` (nilai sama dengan Next.js), `DATABASE_URL` (URL pooled, sama dengan aturan di atas), `PORT` (diisi Render). Opsional: `DELAY_CATEGORY` (bawaan 1,5), `DELAY_DOSEN_MIN`, `DELAY_DOSEN_MAX`, `SISA_IN_PROGRESS_MENIT` (bawaan 10). Contoh di `crawler/.env.example`.
- Nilai rahasia dibuat sendiri dan tidak pernah ditulis di repo atau di chat. File `.env` wajib di-gitignore.
- Pengaturan Render: Language Docker, Root Directory `crawler`, Dockerfile Path `./Dockerfile`, Health Check Path `/health`. Tidak ada skrip `.sh`. Di Vercel, `CRAWLER_URL` berisi alamat layanan Render (`https://nama-layanan.onrender.com`).

### 8.1 Hak menjalankan crawling

| Peran         | Semua dosen | Satu dosen (pilih) | Diri sendiri                      |
| ------------- | ----------- | ------------------ | --------------------------------- |
| Staff Kaprodi | ya          | ya                 | ya, bila sudah mengisi `sinta_id` |
| Kaprodi       | tidak       | tidak              | ya, bila sudah mengisi `sinta_id` |
| Dosen         | tidak       | tidak              | ya, bila sudah mengisi `sinta_id` |
| Kaprodi       | tidak       | tidak              | ya, bila sudah mengisi `sinta_id` |
| Dosen         | tidak       | tidak              | ya, bila sudah mengisi `sinta_id` |
| Mahasiswa     | tidak       | tidak              | tidak (tidak punya baris `dosen`) |
| Umum          | tidak       | tidak              | tidak (tanpa login)               |

- Pemeriksaan hak dilakukan di Next.js (route handler), sebelum memanggil layanan Python. Layanan Python hanya memeriksa `X-Internal-Key`.
- Route Next.js: `POST /api/dosen/sinkron` untuk diri sendiri (`sinta_id` diambil dari baris dosen yang user_id-nya sama dengan sub sesi), dan `POST /api/staff-kaprodi/sinkron` untuk Staff Kaprodi (body berisi `sinta_id` opsional; kosong berarti semua dosen).
- Route `POST /api/dosen/sinkron` menolak bila baris `dosen` belum ada, dengan pesan untuk mengisi `sinta_id` dulu.
- Aturan 7 hari berlaku untuk semua peran, termasuk Staff Kaprodi. Staff Kaprodi tidak bisa memaksa sinkron sebelum 7 hari, kecuali untuk dosen yang status terakhirnya FAILED atau PARTIAL.
- Hanya satu crawl berjalan dalam satu waktu. Permintaan kedua ditolak dengan pesan "sedang berjalan", tidak diantrekan.

### 8.2 Ping warm-up dan catatan untuk front-end (keputusan 2026-11-22)

**Ping warm-up:**

- Dikirim hanya saat halaman tombol sinkron modul 7 dibuka. Tidak dikirim di halaman modul 4 atau halaman modul 7 lainnya.
- Browser memanggil route Next.js `GET /api/crawler/health`. Route itu, dari server, meneruskan `GET /health` ke Render. Browser tidak pernah memanggil Render langsung.
- Ping dikirim di background. Halaman tidak menunggu hasilnya untuk tampil.
- Ping bukan jaminan. Kalau user menekan tombol sebelum Render bangun, route sinkron tetap bisa lambat atau gagal. Karena itu tombol harus menunggu status siap (lihat di bawah).

**Teks dan status tombol sinkron:**

- Selama `/health` belum membalas `200 OK`: tampilkan teks **"Server sedang bersiap..."** dan tombol sinkron dalam keadaan nonaktif.
- Setelah `/health` membalas `200 OK`: hilangkan teks tersebut dan aktifkan tombol.
- Usulan: bila `/health` belum `200 OK` setelah 60 detik, tampilkan "Server belum merespons, coba lagi sebentar" dan tombol tetap nonaktif. Belum diputuskan tim.

**Setelah tombol ditekan:**

- Respons `202 Accepted`: mulai polling status (tiap 5–10 detik). Tampilkan indikator sedang berjalan.
- Respons `409` dengan pesan "sedang berjalan": tampilkan pesan itu apa adanya. Jangan diubah menjadi pesan lain.
- Setelah status tidak lagi `IN_PROGRESS`: tampilkan hasil `SUCCESS`, `PARTIAL`, atau `FAILED`, lalu aktifkan kembali tombol.

**Informasi per dosen:**

- Dosen dengan `sinkron` terakhir berstatus `SUCCESS` dan belum 7 hari: tampilkan tanggal sinkron terakhir dan keterangan bahwa sinkron bisa dilakukan lagi setelah 7 hari.
- Dosen dengan status terakhir `FAILED` atau `PARTIAL`: tombol tetap aktif tanpa menunggu 7 hari.

**Tampilan menurut peran (8.1, 5.6, dan 5.7):**

- Peran tanpa hak crawl (Mahasiswa, Umum, Kaprodi untuk dosen lain): tombol crawl tidak ditampilkan. Pemeriksaan tetap di server.
- Dosen, Kaprodi, dan Staff Kaprodi yang belum mengisi `sinta_id`: tombol crawl "diri sendiri" tidak ditampilkan, dan diganti pesan "isi sinta_id dulu" dengan tautan ke pengisian `sinta_id`.
- Staff Kaprodi: tombol "sinkron semua" dan "pilih dosen" tampil walaupun dirinya belum mengisi `sinta_id`.
- Umum (tanpa login): hanya bisa melihat data. Tombol tambah, ubah, hapus tidak ditampilkan, dan tombol login yang muncul. Bila tombol tambah, ubah, hapus tetap diklik, arahkan ke login.
- Mahasiswa: hanya bisa melihat data, tanpa tombol tambah, ubah, hapus, atau crawl.
- Setiap data tridarma menampilkan label sumbernya (SINTA atau manual). Tombol ubah dan hapus tampil untuk data milik sendiri, baik `manual` maupun SINTA (5.7). Pesan konfirmasi hapus sebaiknya menjelaskan bahwa data tetap ada untuk dosen lain bila masih ada yang tertaut.
- Nama orang yang ditampilkan pada data berasal dari teks `penulis` (publikasi, buku) atau `inventor` (HKI) apa adanya, bukan dari daftar dosen tertaut. Dosen tertaut hanya ditampilkan terpisah di halaman detail.
- Daftar "Pilih Dosen" tidak memuat dosen yang sedang ditampilkan. Kartu dosen milik pengguna ada di urutan pertama dengan penanda "Anda", supaya mudah kembali ke datanya sendiri.
- Default tampilan (5.9): dosen, Kaprodi, atau Staff Kaprodi yang sudah punya `dosen_id` di sesi membuka tab tridarma dengan `dosen_id` miliknya sendiri. Dosen lain dilihat lewat dropdown filter, yang mengganti `dosen_id`. Peran tanpa `dosen_id` (Umum, Mahasiswa, atau yang belum mengisi `sinta_id`) memanggil tanpa filter atau memilih dosen dulu. Server tidak menentukan default ini.
- Form tambah data manual menampilkan pesan 409 duplikat apa adanya, termasuk pesan "sudah ada di data". Bila respons `200` memuat `ditautkan = true`, tampilkan pesan bahwa data itu sudah ada dan sudah dihubungkan ke akun pengguna, lengkap dengan judulnya. Tidak ada tombol tambahan.
- Bagian pengajaran (5.4): Kaprodi dan Staff Kaprodi hanya melihat `kelas` dan `berkas_pengajaran`, jadi tombol tambah, ubah, hapus di bagian itu tidak ditampilkan untuk mereka. Mahasiswa dan Umum tidak melihat bagian ini sama sekali.

### 8.3 Kontrak layanan crawler (issue #15)

Penerapan di `crawler/app/main.py` dan `crawler/app/loader.py`. Galat memakai kunci `message`, sama dengan 6.7.

`POST /sync`, header `X-Internal-Key` wajib. Body (semua opsional):

```json
{ "sinta_id": "6681751", "pemicu_id": "<uuid sub SSO>", "pemicu_nama": "<nama dari sesi>" }
```

| Respons | Kapan                                                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `202`   | Ada dosen yang diproses. `{ "message", "data": { "diproses": [sinta_id], "dilewati": [sinta_id] } }`. Crawl berjalan di background. |
| `200`   | Semua dosen yang diminta dilewati aturan 7 hari. Bentuk `data` sama. Tetap dicatat di `log_aktivitas`.                              |
| `401`   | Header kunci tidak ada atau salah.                                                                                                  |
| `404`   | `sinta_id` dikirim tetapi tidak ada di tabel `dosen`. Layanan tidak membuat baris `dosen`.                                          |
| `409`   | Crawl lain sedang berjalan: `{ "message": "Sinkron sedang berjalan" }`. Tidak diantrekan.                                           |
| `422`   | Body tidak valid, misalnya `pemicu_id` bukan UUID.                                                                                  |

Aturan penerapan:

- `sinta_id` kosong atau tidak dikirim berarti semua dosen yang punya `sinta_id` dan lolos aturan 7 hari.
- Pemilihan dosen dan penandaan `IN_PROGRESS` dilakukan dalam satu transaksi (`SELECT ... FOR UPDATE` lalu `UPDATE`). Logika aturannya fungsi murni `perlu_sinkron`, dan status akhirnya `tentukan_status`.
- Baris yang sudah `IN_PROGRESS` ikut diproses, karena di luar crawl yang sedang berjalan status itu berarti baris sudah dipesan Next.js (langkah 3 di atas) setelah aturan yang sama dicek di sana. Jadi route Next.js (#16) boleh memesan `IN_PROGRESS` lebih dulu atau tidak, dua-duanya jalan.
- Kunci "satu crawl" berada di memori layanan (`threading.Lock`), karena URL pooled Neon (mode transaksi) tidak mendukung advisory lock sesi. Ini cukup untuk satu instance Render. Status per dosen tetap disimpan di database.
- Saat layanan menyala, `IN_PROGRESS` yang `updated_at`-nya lebih tua dari `SISA_IN_PROGRESS_MENIT` ditandai `FAILED`. Yang lebih muda dibiarkan, supaya pesanan Next.js yang membangunkan layanan tidak ikut terhapus.
- Bila crawl berhenti karena galat tak terduga, dosen yang belum selesai ditandai `FAILED`.
- `log_aktivitas`: satu baris per permintaan, `modul = 7`, `aksi = sinkron`, `objek = dosen`, `user_id` dan `user_nama` dari `pemicu_id` dan `pemicu_nama`, `detail` misalnya `Pemicu: X. Target: sinta_id 6681751. Hasil: 6681751 SUCCESS. Dilewati (aturan 7 hari): ...`. Route Next.js (#16) perlu mengirim `pemicu_id` dan `pemicu_nama` dari sesi.
- Jalan lokal: dari `crawler/app`, `uvicorn main:app --port 8000` dengan `crawler/.env`. Docker: `docker build -t crawler crawler/`. Dependensi tes ada di `crawler/requirements-dev.txt` (`httpx` untuk `TestClient`).

### 8.4 Route Next.js sinkron (issue #16)

Penerapan di `src/app/api/dosen/sinkron/`, `src/app/api/staff-kaprodi/sinkron/`, `src/app/api/crawler/health/`, dengan logika di `src/lib/sinkron.ts` (aturan 7 hari), `src/lib/sinkron-proses.ts` (alur pesan dan panggil), dan `src/lib/crawler-client.ts` (HTTP ke Python). Galat memakai kunci `message` (6.7).

| Route                             | Peran                         | Keterangan                                                                                                                                                                             |
| --------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/dosen/sinkron`         | Dosen, Kaprodi, Staff Kaprodi | Sinkron diri sendiri. `sinta_id` dari baris `dosen` milik `sub` sesi. `400` "Isi sinta_id dulu..." bila baris `dosen` belum ada.                                                       |
| `POST /api/staff-kaprodi/sinkron` | Staff Kaprodi                 | Body `{ "sinta_id": "..." }` opsional. Kosong, `null`, atau `""` berarti semua dosen yang punya `sinta_id`. `404` bila `sinta_id` tidak terdaftar. Body rusak `400`.                   |
| `GET /api/dosen/sinkron/status`   | Dosen, Kaprodi, Staff Kaprodi | Baca `sync_status` dan `last_synced_at` dari database untuk polling. Tanpa parameter: baris milik sendiri. `?sinta_id=` atau `?semua=true`: hanya Staff Kaprodi (`403` untuk lainnya). |
| `GET /api/crawler/health`         | Dosen, Kaprodi, Staff Kaprodi | Meneruskan `GET /health` ke layanan Python dari server. `200 { "status": "ok" }`, `503` bila belum merespons (tunggu 8 detik), `500` bila `CRAWLER_URL` atau `INTERNAL_KEY` kosong.    |

Mahasiswa dan Umum mendapat `403` (atau `401` tanpa login) di semua route di atas, dicek di `src/proxy.ts` dan di handler (`getSinkronPermissions`).

Urutan di route sinkron:

1. Cek sesi dan hak. `CRAWLER_URL` dan `INTERNAL_KEY` dicek sebelum ada perubahan di database.
2. Aturan 7 hari (`klasifikasiSinkron`): `berjalan` (IN_PROGRESS), `boleh` (belum pernah sinkron, FAILED, PARTIAL, atau SUCCESS lebih dari 7 hari), `tunggu` (SUCCESS dalam 7 hari). Tidak ada opsi paksa. Status kosong dianggap belum pernah sinkron, sama dengan `perlu_sinkron` di crawler.
3. Semua dosen `tunggu`, tidak ada yang `boleh` dan tidak ada `berjalan`: `200` "Tidak ada dosen yang perlu disinkron (aturan 7 hari)", layanan crawler tidak dipanggil, dicatat di `log_aktivitas`. Ada yang `berjalan` tetapi tidak ada yang `boleh`: `409` "Sinkron sedang berjalan" (termasuk dosen yang memicu saat Staff Kaprodi sedang sinkron semua).
4. `updateMany` mengubah baris yang `boleh` menjadi `IN_PROGRESS` dengan kondisi yang sama diulang di SQL (`kondisiBolehSinkron`). Cabang `sync_status IS NULL` ditulis eksplisit, karena `sync_status <> 'IN_PROGRESS'` membuang baris NULL. Tidak ada baris yang berubah: `409` "Sinkron sedang berjalan".
5. `POST {CRAWLER_URL}/sync` dengan `X-Internal-Key`, `pemicu_id`, dan `pemicu_nama` dari sesi (8.3). Timeout 20 detik, `maxDuration` fungsi 30 detik. `202` dari layanan dibalas `202 { "message": "Sinkron dimulai", "data": { "diproses": [sinta_id], "dilewati": [...] } }`.
6. Bila layanan tidak jadi menjalankan crawl (`409`, `404`, `200`, galat jaringan, timeout, 5xx, atau kunci ditolak), pesanan `IN_PROGRESS` dikembalikan ke status sebelumnya (hanya baris yang masih `IN_PROGRESS`), lalu balas `409`, `404`, `200`, atau `503` "Layanan crawler belum bisa dihubungi. Coba lagi sebentar." Detail galat dan nilai `INTERNAL_KEY` tidak dikirim ke klien.

`dilewati` di respons Next.js berisi objek `{ sinta_id, sync_status, last_synced_at, bisa_sinkron_lagi_pada }`, supaya front-end bisa menampilkan tanggal sinkron berikutnya (8.2). Berbeda dengan layanan Python yang hanya mengirim daftar `sinta_id`.

`GET /api/dosen/sinkron/status` membalas `{ "data": { sinta_id, sync_status, last_synced_at, berjalan, bisa_sinkron, bisa_sinkron_lagi_pada } }`, dan `{ "data": { "berjalan", "items": [...] } }` untuk `?semua=true`. `bisa_sinkron` mengikuti aturan 7 hari, tidak bergantung pada peran penanya. `Cache-Control: no-store`.

Log aktivitas: satu sinkron menghasilkan dua baris dengan `modul = 7`, `aksi = sinkron`. Route Next.js mencatat **permintaan** (pemicu, target, dosen yang diproses dan dilewati) lewat `catatLog`. Layanan Python mencatat **hasil** (SUCCESS, PARTIAL, FAILED per dosen) saat crawl selesai (8.3). Permintaan yang ditolak `409` tidak dicatat.

Batas yang diterima: `IN_PROGRESS` yang tertinggal (misalnya fungsi Vercel mati setelah memesan dan sebelum mengembalikan) hanya dibersihkan saat layanan Python menyala (8, `SISA_IN_PROGRESS_MENIT`), jadi sampai itu route sinkron membalas `409` untuk dosen tersebut.

**Catatan untuk front-end (8.2).** Panggil `GET /api/crawler/health` hanya dari halaman tombol sinkron modul 7, di background, dan ulangi sampai `200` (satu panggilan menunggu paling lama 8 detik). Layanan paket gratis tidur setelah 15 menit dan tiap ping membangunkannya.

### 8.5 Halaman Dosen (front-end)

`/tridharma/dosen`, menu "Dosen" di sidebar. Ini pengecualian dari halaman baca tridarma yang publik (5.6): hanya Kaprodi dan Staff Kaprodi (serta alias `Admin`). Tanpa login diarahkan ke `/sso/login`, peran lain ditolak. Dicek di `src/proxy.ts` (lewat `evaluateRouteRbac`) dan di halaman. Endpoint `GET /api/tridarma/dosen` tetap publik (5.9).

- Kartu total dosen: jumlah baris tabel `dosen`, mengisi lebar halaman, dengan tombol "Tarik Data Semua Dosen" di sampingnya (di bawahnya pada layar sempit).
- Tombol sinkron semua: membuka dialog konfirmasi, lalu memanggil `POST /api/staff-kaprodi/sinkron` tanpa `sinta_id` dan memantau `GET /api/dosen/sinkron/status?semua=true`. Aturan 7 hari tetap berlaku, dan jumlah dosen yang diproses dan dilewati ditampilkan.
- Tabel, 10 baris per halaman, urut nama: nomor, nama (`dosen.nama`; bila kosong ditulis "Nama belum tersedia" beserta SINTA ID), status (`sync_status`), terakhir tarik data (`last_synced_at`, WIB), dan aksi.
- Staff Kaprodi: tombol memanggil `POST /api/staff-kaprodi/sinkron` dengan `sinta_id` baris itu, lalu memantau `GET /api/dosen/sinkron/status?sinta_id=`. Semua tombol nonaktif selama layanan crawler belum siap atau ada satu penarikan yang berjalan. Baris `SUCCESS` yang belum 7 hari nonaktif dan menampilkan kapan bisa lagi.
- Kaprodi: semua tombol (termasuk sinkron semua) nonaktif, dan layanan crawler tidak di-ping.

### 8.6 Halaman detail data tridarma (front-end)

`/tridharma/{publikasi,penelitian,pengabdian,hki,buku}/[id]`, dibuka dari ikon mata di tabel. Terbuka untuk semua peran termasuk Umum (5.6). Data dari endpoint detail (5.9). Id yang tidak ada, atau kegiatan yang jenisnya tidak sesuai rute, menampilkan halaman tidak ditemukan.

- Tombol Kembali membawa filter dan nomor halaman daftar. Tombol Ubah dan Hapus hanya bila `bisa_diubah`; setelah hapus kembali ke daftar.
- Publikasi menampilkan tombol ke tiap alamat sumber (`tautan` dan `link`), hanya alamat `http` atau `https`.
- Penelitian, pengabdian, HKI, dan buku tidak punya tautan per data, jadi yang ditampilkan tautan profil SINTA dosen yang tertaut.

### 8.7 Skor dan metrik SINTA di dashboard (front-end)

Di `/tridharma/dashboard`, bagian "Skor dan Metrik SINTA" muncul bila satu dosen ditampilkan (diri sendiri atau `?dosen=`), tidak pada ringkasan seluruh dosen. Terbuka untuk semua peran (5.9).

- Dua kolom pada layar lebar, menumpuk pada layar yang lebih sempit: empat skor `sinta_skor` dalam kisi 2x2 (`SINTA Score Overall`, `SINTA Score 3Yr`, `Affil Score`, `Affil Score 3Yr`) di kiri, tabel metrik di kanan.
- Tabel `sinta_metrik` dengan kolom Scopus, Google Scholar, WOS. Urutan baris mengikuti halaman SINTA: Article, Citation, Cited Document, H-Index, i10-Index, G-Index.
- Waktu `last_synced_at` ditampilkan bila ada. Dosen tanpa skor dan metrik mendapat keterangan bahwa data belum ditarik.

## 9. Porting MariaDB ke Postgres (Neon) dan Prisma

**Kode Python (`sinta_to_db.py` menjadi `loader.py`):**

| MariaDB                                   | Postgres                                                           |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `pymysql`, `DictCursor`                   | `psycopg` v3, `dict_row`                                           |
| `INSERT ... ON DUPLICATE KEY UPDATE`      | `INSERT ... ON CONFLICT (kolom_unik) DO UPDATE SET k = EXCLUDED.k` |
| `INSERT IGNORE`                           | `INSERT ... ON CONFLICT DO NOTHING`                                |
| `VALUES(kolom)` di dalam update           | `EXCLUDED.kolom`                                                   |
| `IF(a, b, c)`                             | `CASE WHEN a THEN b ELSE c END`                                    |
| `NOW() - INTERVAL %s DAY`                 | `NOW() - (%s * INTERVAL '1 day')`                                  |
| `UPDATE ... JOIN` (di `backfill_anggota`) | `UPDATE ... SET ... FROM ... WHERE ...`                            |
| Backtick                                  | Tanda kutip ganda atau tanpa pembungkus                            |
| `DB_CONFIG` dengan `root` tanpa password  | `DATABASE_URL` dari environment, `sslmode=require`                 |
| `main()` dan argparse                     | `pilih_dosen` dan `jalankan_sinkron` untuk FastAPI (8.3)           |

Placeholder `%s`, `COALESCE`, `GREATEST`, `NULLIF`, `CONCAT_WS` tetap bisa dipakai. Uji penulisan nilai string ke kolom enum Postgres.

**Skema Prisma:**

- Kolom `publikasi.sumber` (tipe SET) **dihapus**. Nilainya dihitung dari `publikasi_dosen.source` saat dibaca. Fungsi `sinkron_sumber` di Python ikut dihapus. Catatan: ini beda dengan kolom `sumber` (`sinta` atau `manual`) yang baru di 5.3. Kolom baru itu adalah asal baris, bukan asal sumber per paper.
- Kolom `publikasi.sumber` (tipe SET) **dihapus**. Nilainya dihitung dari `publikasi_dosen.source` saat dibaca. Fungsi `sinkron_sumber` di Python ikut dihapus. Catatan: ini beda dengan kolom `sumber` (`sinta` atau `manual`) yang baru di 5.3. Kolom baru itu adalah asal baris, bukan asal sumber per paper.
- `kegiatan.updated_at`: Prisma `@updatedAt` hanya bekerja dari sisi Prisma. Dari Python, isi `updated_at = NOW()` secara eksplisit.
- Tipe: `tinyint` menjadi `SmallInt`, `datetime` menjadi `DateTime`, `enum` menjadi `enum` Prisma, `user_id` menjadi `String` (atau `@db.Uuid`).
- Pakai `@@map` dan `@map` agar nama tabel dan kolom di database tetap `snake_case`, karena SQL di Python memakai nama itu.
- Migrasi memakai URL koneksi langsung (non-pooled); aplikasi memakai URL pooled. Variabel: `DATABASE_URL` dan `DIRECT_URL`.
- **Prisma adalah satu-satunya pemilik skema.** Setiap perubahan skema harus diikuti pengecekan SQL di `crawler/`.

## 10. Struktur folder (usulan)

```
sacibiru-modul/
├─ prisma/
│  ├─ schema.prisma
│  └─ migrations/
├─ src/
│  ├─ app/
│  │  ├─ login/page.tsx               (gerbang login SSO & dev-login lokal)
│  │  ├─ akses-ditolak/page.tsx       (halaman 403 RBAC)
│  │  ├─ tridharma/page.tsx           (baca publik tanpa login)
│  │  ├─ tridharma/page.tsx           (baca publik tanpa login)
│  │  ├─ arsip/page.tsx
│  │  ├─ sso/
│  │  │  ├─ login/route.ts
│  │  │  └─ logout/route.ts
│  │  ├─ auth/
│  │  │  ├─ callback/route.ts
│  │  │  └─ refresh/route.ts
│  │  └─ api/
│  │     ├─ me/route.ts               (data sesi aktif, 401 bila belum login)
│     ├─ profil/route.ts           (GET Profil Saya 6.5; PUT tambah atau ubah sinta_id 5.1)
│  │     ├─ dashboard/route.ts        (GET dashboard arsip)
│  │     ├─ dev-login/route.ts        (khusus development, nonaktif di production)
│  │     ├─ crawler/health/route.ts   (ping warm-up ke Render, hanya dipanggil dari halaman sinkron)
│  │     ├─ crawler/health/route.ts   (ping warm-up ke Render, hanya dipanggil dari halaman sinkron)
│  │  │     ├─ dosen/sinkron/route.ts
│  │     ├─ dosen/sinkron/status/route.ts
│  │     ├─ staff-kaprodi/sinkron/route.ts
│  │     ├─ log-aktivitas/route.ts    (GET daftar log, Staff Kaprodi dan Kaprodi)
│  │     ├─ arsip/
│  │     │  ├─ route.ts               (GET daftar, POST tambah)
│  │     │  ├─ [id]/route.ts          (GET detail, PATCH ubah, DELETE hapus)
│  │     │  ├─ [id]/validasi/route.ts (PATCH validasi oleh Kaprodi)
│  │     │  ├─ kategori/
│  │     │  │  ├─ route.ts            (GET daftar, POST tambah)
│  │     │  │  └─ [id]/route.ts       (PATCH ubah, DELETE hapus)
│  │     │  └─ validasi/route.ts      (GET daftar untuk halaman Validasi)
│  │     └─ tridarma/
│  │        ├─ opsi/route.ts          (GET pilihan dropdown filter, 5.9)
│  │        ├─ dosen/...              (GET daftar dan profil, 5.9)
│  │        ├─ publikasi/...          (GET daftar dan detail 5.9; CRUD manual milik sendiri dan penautan otomatis 5.7)
│  │        ├─ kegiatan/...           (GET daftar dan detail 5.9; CRUD manual milik sendiri dan penautan otomatis 5.7)
│  │        ├─ iprs/...               (GET daftar dan detail 5.9; CRUD manual milik sendiri dan penautan otomatis 5.7)
│  │        ├─ buku/...               (GET daftar dan detail 5.9; CRUD manual milik sendiri dan penautan otomatis 5.7)
│  │        └─ pengajaran/...         (matkul CRUD untuk Kaprodi dan Staff Kaprodi; kelas dan berkas read-only untuk Kaprodi dan Staff Kaprodi, CRUD milik sendiri untuk Dosen)
│  ├─ lib/
│  │  ├─ db.ts
│  │  ├─ session.ts
│  │  ├─ sso.ts
│  │  ├─ auth-log.ts              (pintasan catatLog untuk login)
│  │  ├─ log-aktivitas.ts         (helper catatLog)
│  │  ├─ log-aktivitas-daftar.ts  (filter dan query daftar log)
│  │  ├─ dosen-sesi.ts            (cariDosenIdSesi untuk login dan refresh)
│  │  ├─ retensi.ts               (hitungRetensi: logika murni status retensi)
│  │  ├─ arsip.ts                 (validasi dan query arsip)
│  │  ├─ kategori.ts              (validasi dan query kategori)
│  │  ├─ dashboard.ts             (query dashboard arsip)
│  │  ├─ tridarma.ts              (konstanta modul 7: STATUS_IPRS_MANUAL, SUMBER_SINTA, SUMBER_MANUAL)
│  │  ├─ kunci.ts                 (kunci anti-dobel dan normNama, padanan loader.py)
│  │  ├─ buku.ts                  (validasi dan parsing tulis buku manual, CRUD buku)
│  │  ├─ kegiatan.ts              (validasi tulis kegiatan, pemecahan tim, rencana perubahan anggota; fungsi murni)
│  │  ├─ kegiatan-tulis.ts        (tambah, ubah, hapus kegiatan manual: tautan otomatis, transaksi, log)
│  │  ├─ tridarma-baca.ts         (parameter, pagination, bisa_diubah, dan pembungkus respons endpoint baca)
│  │  ├─ tridarma-data.ts         (query dan bentuk respons dosen, publikasi, kegiatan, iprs, buku)
│  │  ├─ tridarma-opsi.ts         (pilihan dropdown filter: daftar tetap dan nilai unik dari data)
│  │  ├─ sinkron.ts               (aturan 7 hari dan kondisi updateMany atomik, logika murni)
│  │  ├─ sinkron-proses.ts        (alur pesan IN_PROGRESS, panggil layanan, kembalikan pesanan, log)
│  │  ├─ sinta-id.ts                (tambah dan ubah sinta_id, pelepasan tautan SINTA)
│  │  ├─ rbac.ts
│  │  └─ crawler-client.ts        (HTTP ke layanan Python: health dan sync)
│  └─ proxy.ts                        (Next.js 16 Proxy: refresh sesi & RBAC rute)
├─ crawler/
│  ├─ app/
│  │  ├─ main.py
│  │  ├─ sinta.py
│  │  ├─ loader.py
│  │  └─ config.py
│  ├─ tests/
│  │  ├─ test_norm_nama.py        (unittest)
│  │  ├─ test_kegiatan_iprs.py    (parser dan loader kegiatan/IPRS; tes integrasi opsional lewat CRAWLER_TEST_DATABASE_URL)
│  │  ├─ test_gabung_manual.py    (penggabungan baris manual oleh crawl; tes integrasi opsional, selalu di-rollback)
│  │  ├─ test_kunci.py            (kunci anti-dobel dan norm_nama terhadap fixture bersama)
│  │  ├─ test_main.py             (endpoint /health dan /sync: 401, 202, 404, 409)
│  │  ├─ test_sinkron.py          (aturan 7 hari, status akhir, pemilihan dosen, pembersihan IN_PROGRESS)
│  │  └─ fixtures/kunci.json      (masukan dan kunci yang diharapkan, dibaca juga oleh tests/lib/kunci.test.ts)
│  ├─ requirements.txt
│  ├─ requirements-dev.txt         (httpx untuk TestClient)
│  ├─ Dockerfile
│  └─ .env.example
├─ tests/                         (Vitest, di luar src/, struktur meniru src/)
│  ├─ helpers/fixtures.ts
│  ├─ lib/                        (retensi, log-aktivitas, log-aktivitas-daftar, kategori, arsip, arsip-validasi, dashboard, dosen-sesi, rbac-arsip, kunci, sinkron, rbac-sinkron, kegiatan)
│  ├─ api/                        (kategori, arsip, dashboard, log-aktivitas, sinkron, sinkron-status-health, tridarma-baca, tridarma-opsi, tridarma-kegiatan: handler dengan database dan layanan crawler tiruan)
│  └─ proxy.test.ts               (penyegaran sesi dan dosen_id)
├─ bruno/                         (koleksi Bruno untuk menguji semua endpoint: login dev, sinkron, tridarma, arsip, layanan Python; buka lewat Open Collection)
├─ vitest.config.ts
├─ .env.example
└─ package.json
```

Di `crawler/app/`, `loader.py` mengimpor `sinta.py` dengan `import sinta`. Nama file dan impor harus sama.

**Batas kerja back-end di repo bersama:** pemilik back-end memegang `prisma/`, `src/app/api/**`, `src/app/sso/**`, `src/app/auth/**`, `src/lib/**`, `src/proxy.ts`, dan `crawler/`. File UI dan komponen milik front-end, jangan diedit tanpa diminta.

## 11. Masalah yang sudah diketahui di kode crawler yang ada

Temuan dari tinjauan `sinta.py` dan `sinta_to_db.py` (kode ini sudah terbukti hasilnya baik di JSON):

1. Jeda antar tab sudah ditetapkan 1,5 detik (12 nomor 8). Temuan ini ditutup.
2. `parse_profile_overview`: angka seperti `1.234` diperlakukan sebagai desimal. Bila SINTA memakai titik sebagai pemisah ribuan, skor akan keliru. Cek dengan HTML asli.
3. `simpan_kegiatan` memanggil `muat_peta_dosen` untuk setiap baris, yaitu satu query tambahan per kegiatan. Pindahkan ke luar loop.
4. Untuk ID yang tidak ada (404), `fetch` mengembalikan `None` dan pesannya menjadi "Gagal menghubungi SINTA". Retry sekitar 12 detik tidak perlu untuk 404.
5. `norm_nama` membuang semua teks setelah koma pertama. Nama berformat "Nama, Nama" bisa terpotong.

## 12. Keputusan terbuka (tanyakan ke pemilik proyek)

Nomor disimpan tetap supaya referensi di bagian lain tetap benar. Yang sudah diputuskan ditandai.

1. _(Sudah diputuskan: pengisian `sinta_id` untuk Staff Kaprodi opsional. Lihat 5.1.)_
2. _(Sudah diputuskan 2026-11-22: `kelas` per kelas, yaitu mata kuliah + dosen + tahun ajaran + semester. Lihat 5.4.)_
3. _(Sudah diputuskan 2026-11-22: hak crawl semua dosen dan satu dosen hanya untuk Staff Kaprodi. Kaprodi tidak punya hak ini. Lihat 8.1.)_
4. _(Sudah diputuskan 2026-11-22: hak akses Modul 7 per peran. Lihat 5.6 dan 8.1. Persetujuan `ACC dosen lain` dihapus, karena Kaprodi tidak perlu melakukan ACC dosen lain.)_
5. _(Sudah diputuskan 2026-11-22: `kelas` per kelas, yaitu mata kuliah + dosen + tahun ajaran + semester. Lihat 5.4.)_
6. _(Sudah diputuskan 2026-11-22: hak crawl semua dosen dan satu dosen hanya untuk Staff Kaprodi. Kaprodi tidak punya hak ini. Lihat 8.1.)_
7. _(Sudah diputuskan 2026-11-22: hak akses Modul 7 per peran. Lihat 5.6 dan 8.1. Persetujuan `ACC dosen lain` dihapus, karena Kaprodi tidak perlu melakukan ACC dosen lain.)_
8. _(Sudah diputuskan: nomor arsip diisi manual dan wajib. Lihat 6.3.)_
9. _(Sudah diputuskan: status retensi Aktif, Inaktif, dan Dimusnahkan. Lihat 6.3.)_
10. _(Sudah diputuskan 2026-11-22: Next.js di Vercel, layanan crawler di Render. Lihat 2 dan 8.)_
11. _(Sudah diputuskan 2026-11-22: jeda crawling 1,5 detik per tab. Lihat 5.3.)_
12. _(Sudah diputuskan 2026-11-22: saat crawl sedang berjalan, permintaan crawl satu dosen ditolak dengan pesan "sedang berjalan", tidak diantrekan. Lihat 8.)_
13. _(Sudah diputuskan 2026-11-22: dosen memicu crawl dirinya saat Staff Kaprodi sedang sinkron semua, permintaan ditolak dengan pesan "sedang berjalan", tidak diantrekan. Lihat 8.)_
14. _(Sudah diputuskan 2026-11-22: dosen dengan status terakhir `FAILED` atau `PARTIAL` boleh disinkron ulang sebelum 7 hari. Dosen dengan status `SUCCESS` mengikuti aturan 7 hari. Lihat 5.3.)_
15. _(Sudah diputuskan 2026-11-22: Next.js di Vercel, layanan crawler di Render. Lihat 2 dan 8.)_
16. _(Sudah diputuskan 2026-11-22: jeda crawling 1,5 detik per tab. Lihat 5.3.)_
17. _(Sudah diputuskan 2026-11-22: saat crawl sedang berjalan, permintaan crawl satu dosen ditolak dengan pesan "sedang berjalan", tidak diantrekan. Lihat 8.)_
18. _(Sudah diputuskan 2026-11-22: dosen memicu crawl dirinya saat Staff Kaprodi sedang sinkron semua, permintaan ditolak dengan pesan "sedang berjalan", tidak diantrekan. Lihat 8.)_
19. _(Sudah diputuskan 2026-11-22: dosen dengan status terakhir `FAILED` atau `PARTIAL` boleh disinkron ulang sebelum 7 hari. Dosen dengan status `SUCCESS` mengikuti aturan 7 hari. Lihat 5.3.)_
20. **Pencabutan sesi.** Karena sesi disimpan di cookie, akun yang dicabut admin SSO baru terasa saat refresh berikutnya gagal. Diterima untuk skala tugas ini. Perlu persetujuan tim.
21. _(Sudah diputuskan 2026-11-21: Dosen boleh melihat Dashboard. Lihat 6.1.)_
22. _(Sebagian sudah diputuskan 2026-11-22: CRUD data manual untuk publikasi, kegiatan, IPRS, dan buku oleh Dosen, Kaprodi, dan Staff Kaprodi, untuk data milik sendiri. Duplikat ditolak. Lihat 5.7. Untuk pengajaran sudah diputuskan di 5.4.)_
23. **Dosen melihat kelas dan berkas milik dosen lain.** Apakah Dosen boleh melihat `kelas` dan `berkas_pengajaran` dari dosen lain, atau hanya miliknya sendiri? Ditunda, akan dibahas nanti.
24. _(Sudah diputuskan 2026-11-22, diubah 2026-11-23: data manual yang kemudian ditemukan crawl digabung menjadi satu baris. `sumber` tetap `manual` (bukan lagi berubah menjadi `sinta`, lihat nomor 21). Lihat 5.3.)_
25. _(Sudah diputuskan 2026-11-22: status IPRS hasil crawl disimpan apa adanya dari SINTA, IPRS manual diisi `Diterima`. Lihat 5.3 dan 5.7.)_
26. _(Sudah diputuskan 2026-11-22: `publikasi_dosen.source` untuk data manual bernilai `manual`. Lihat 5.7.)_
27. _(Sudah diputuskan 2026-11-23: data SINTA yang diubah lewat CRUD berubah menjadi `sumber = manual`, supaya crawl hanya mengisi kolom yang kosong. Lihat 5.7 dan nomor 21.)_
28. _(Sudah diputuskan 2026-11-23: diterima. Data SINTA yang dihapus atau dilepas tautannya boleh muncul lagi saat crawl berikutnya.)_
29. _(Sudah diputuskan 2026-11-23: pilihan (b). Baris `manual` tetap `manual` saat digabung crawl, sehingga crawl selalu hanya mengisi kolom yang kosong dan isian pengguna terlindungi di setiap crawl. Sebelumnya `sumber` kembali menjadi `sinta`, sehingga perlindungan dari nomor 19 hanya bertahan satu kali crawl. Lihat 5.3.)_
30. **Pencocokan nama untuk tautan publikasi, HKI, dan buku.** Belum diputuskan, sedang dibahas tim. Jangan dibangun sebelum diputuskan. Saat ini tautan `publikasi_dosen`, `iprs_dosen`, dan `buku_dosen` hanya berasal dari daftar SINTA dosen yang di-crawl, dan teks penulis, pemegang, dan inventor tidak dicocokkan ke dosen (5.3 dan 5.7). Hanya `kegiatan` yang sudah mencocokkan nama peserta ke `dosen.nama_normal` (5.3). Akibatnya paper yang memuat nama dosen B tetapi tidak ada di halaman SINTA B tidak tertaut ke B (contoh: nama ditulis `Muhammad, Raditya`, atau daftar SINTA terpotong batas 10 item). Pertanyaannya: apakah pencocokan nama ditambahkan untuk ketiga jenis data itu? Bila ya, usulan berikut belum disetujui dan perlu diputuskan satu per satu:
    - **Aturan pencocokan (usulan).** Kumpulan kata nama yang sama setelah normalisasi (`norm_nama`), tanpa peduli urutan kata (`Muhammad, Raditya` sama dengan `Raditya Muhammad`). Hanya cocok bila tepat satu dosen, dan nama dosen minimal dua kata supaya nama satu kata tidak salah cocok. Pemisah nama dalam teks: `;` bila ada, selain itu koma. Format teks berbeda per sumber (Garuda `;` dan nama belakang dulu, Google Scholar dan HKI koma, Scopus satu nama dengan inisial atau gelar), jadi hasilnya perlu dicek.
    - **Penanda asal tautan (usulan).** Satu nilai baru `nama` di enum `PublikasiSource` (`publikasi_dosen.source`, tanpa kolom baru), dan satu kolom `asal` (`sinta` atau `nama`, bawaan `sinta`) di `iprs_dosen` dan `buku_dosen`. Baris yang ada otomatis `sinta`. `kegiatan_anggota` tidak berubah. Alternatif: satu tabel terpisah untuk tautan hasil nama, yang lebih rumit karena tiap query baca `dosen_id` harus menggabungkan dua sumber. Tanpa penanda, tautan hasil nama tidak bisa dibedakan dari tautan SINTA, jadi tidak bisa ditinjau atau ditarik kembali bila aturan pencocokan diperbaiki.
    - **Bila SINTA kemudian memuat paper yang sama (usulan).** Tautan hasil nama tidak dibuat bila dosen itu sudah punya tautan SINTA untuk item itu, dan tautan hasil nama dihapus saat tautan SINTA muncul.
    - **Hak ubah dan hapus.** Apakah `bisa_diubah` bernilai benar untuk tautan hasil nama (usulan: ya, karena pencocokannya ketat dan tautannya bisa dilepas). Bila ya, kesalahan cocok membuat dosen yang salah bisa mengubah data orang lain.
    - **Tautan yang dilepas.** Apakah tautan hasil nama yang dilepas dosen lewat hapus boleh dibuat lagi oleh sinkron berikutnya (usulan: boleh, sama dengan nomor 20), atau perlu daftar penolakan.
    - **Data yang sudah ada (usulan).** Satu kali backfill. Sebelum menulis, jalankan laporan percobaan yang hanya membaca: daftar tautan yang akan dibuat dan kasus yang meragukan (nama ganda, nama satu kata), untuk ditinjau dulu.
    - **Dampak ke dokumen.** Bila disetujui, 5.3 dan 5.7 (teks penulis tidak dicocokkan) diubah, dan satu migrasi Prisma ditambahkan (kolom `asal`, nilai enum `nama`).

## 13. Di luar cakupan

- Server SSO dan tabel user SSO.
- Upload file (semua berkas berupa link).
- Login SINTA dengan akun dosen.
- Rekap penilaian tridarma TS, TS-1, TS-2, dan tabel "Publikasi Ilmiah Hasil Penelitian DTPS" 10 jenis. **Ditunda (2026-11-22), belum masuk cakupan modul ini.** Jangan dibangun dan jangan dimasukkan ke skema sampai dibuka lagi.
- Grafik profil SINTA (fase berikutnya, lihat 5.5).
- Front-end dan UI, kecuali catatan untuk front-end di 8.2.
- Rekap penilaian tridarma TS, TS-1, TS-2, dan tabel "Publikasi Ilmiah Hasil Penelitian DTPS" 10 jenis. **Ditunda (2026-11-22), belum masuk cakupan modul ini.** Jangan dibangun dan jangan dimasukkan ke skema sampai dibuka lagi.
- Grafik profil SINTA (fase berikutnya, lihat 5.5).
- Front-end dan UI, kecuali catatan untuk front-end di 8.2.
- SerpAPI / Google Scholar lewat API (tidak dipakai lagi).
- Cron job dan monitor uptime untuk layanan crawler.
- Tabel sesi di database. Sesi disimpan di cookie terenkripsi.
- Halaman Users.
- Upload berkas dan edit massal arsip.

## 14. Urutan pengerjaan (usulan)

1. `schema.prisma` dari ERD versi 6 dan migrasi ke Neon, termasuk semua perubahan skema modul 7 dalam satu migrasi (hapus `kegiatan.status`, kolom `sumber` di tabel data tridarma, nilai `manual` di enum `PublikasiSource`).
2. Sisi klien SSO: `/sso/login`, `/auth/callback`, sesi, refresh, logout.
3. Alur login pertama dan pengisian `sinta_id`.
4. `loader.py` versi Postgres dan layanan FastAPI (`/health`, `/sync`), termasuk pengecekan 7 hari dengan pengecualian FAILED/PARTIAL, penolakan permintaan saat crawl berjalan, dan pembersihan `IN_PROGRESS` yang tertinggal. Lalu route Next.js `POST /api/dosen/sinkron`, `POST /api/staff-kaprodi/sinkron`, route status, dan route ping `GET /api/crawler/health`.
5. `loader.py` versi Postgres dan layanan FastAPI (`/health`, `/sync`), termasuk pengecekan 7 hari dengan pengecualian FAILED/PARTIAL, penolakan permintaan saat crawl berjalan, dan pembersihan `IN_PROGRESS` yang tertinggal. Lalu route Next.js `POST /api/dosen/sinkron`, `POST /api/staff-kaprodi/sinkron`, route status, dan route ping `GET /api/crawler/health`.
6. API Modul 4 (kategori, arsip termasuk edit dan validasi, `v_arsip`, log aktivitas).
7. API Modul 7 (tridarma, CRUD manual dengan cek duplikat 5.7, lalu pengajaran dengan aturan 5.4).
8. Tinjauan keamanan sisi SSO, lalu tes untuk logika murni (normalisasi nama, hash, status retensi, upsert, aturan 7 hari, cek duplikat CRUD manual).
9. API Modul 7 (tridarma, CRUD manual dengan cek duplikat 5.7, lalu pengajaran dengan aturan 5.4).
10. Tinjauan keamanan sisi SSO, lalu tes untuk logika murni (normalisasi nama, hash, status retensi, upsert, aturan 7 hari, cek duplikat CRUD manual).

**Status Modul 4 (2026-11-21).** Sudah ada beserta tes: perubahan skema dan `v_arsip`, `hitungRetensi`, helper log aktivitas, API kategori, API arsip, dashboard, validasi arsip oleh Kaprodi, endpoint daftar log aktivitas (6.7), dan profil saya (6.5). Perintah tes: `npm test` (Vitest) dan `python -m unittest discover -s crawler/tests` (Python, dengan dependensi crawler terpasang, misalnya lewat `crawler/.venv`).
