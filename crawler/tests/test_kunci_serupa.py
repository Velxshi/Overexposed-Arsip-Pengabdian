"""kunci_serupa menjalankan SQL aslinya di SQLite. Aturannya sama dengan src/lib/serupa.ts."""

import os
import sqlite3
import sys
import unittest

os.environ.setdefault("DATABASE_URL", "postgresql://tes")
os.environ.setdefault("INTERNAL_KEY", "tes")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))

import loader  # noqa: E402


class CursorSqlite:
    """Meniru cursor psycopg: placeholder %s dan baris berbentuk dict."""

    def __init__(self, db):
        self.cur = db.cursor()

    def execute(self, sql, params=()):
        self.cur.execute(sql.replace("%s", "?"), params)

    def fetchone(self):
        baris = self.cur.fetchone()
        return dict(baris) if baris else None

    def fetchall(self):
        return [dict(b) for b in self.cur.fetchall()]


class KunciSerupaTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.db.execute("CREATE TABLE iprs (id INTEGER, kunci TEXT, judul TEXT, tahun INTEGER, nomor_permohonan TEXT)")
        self.cur = CursorSqlite(self.db)

    def isi(self, *baris):
        self.db.executemany("INSERT INTO iprs VALUES (?, ?, ?, ?, ?)", baris)

    def pakai(self, judul, tahun, nomor):
        k = loader.kunci_iprs(nomor, judul, tahun)
        hasil = loader.kunci_serupa(self.cur, "iprs", "nomor_permohonan", k, judul, tahun, nomor)
        return k, hasil

    def kunci_baris(self, id_):
        return self.db.execute("SELECT kunci FROM iprs WHERE id = ?", (id_,)).fetchone()[0]

    def test_sinta_tanpa_nomor_memakai_kunci_baris_bernomor(self):
        self.isi((1, "lama", "Aplikasi Ujian", 2021, "EC001"))
        _, hasil = self.pakai("aplikasi ujian!", 2021, None)
        self.assertEqual(hasil, "lama")
        self.assertEqual(self.kunci_baris(1), "lama")

    def test_sinta_bernomor_memindahkan_kunci_baris_tanpa_nomor(self):
        self.isi((1, "lama", "Aplikasi Ujian", 2021, None))
        k, hasil = self.pakai("Aplikasi Ujian", 2021, "EC001")
        self.assertEqual(hasil, k)
        self.assertEqual(self.kunci_baris(1), k)

    def test_nomor_berbeda_tidak_digabung(self):
        self.isi((1, "lama", "Aplikasi Ujian", 2021, "EC001"))
        k, hasil = self.pakai("Aplikasi Ujian", 2021, "EC002")
        self.assertEqual(hasil, k)
        self.assertEqual(self.kunci_baris(1), "lama")

    def test_tahun_berbeda_atau_kosong_tidak_digabung(self):
        self.isi((1, "lama", "Aplikasi Ujian", 2021, None))
        for tahun in (2022, None):
            k, hasil = self.pakai("Aplikasi Ujian", tahun, "EC001")
            self.assertEqual(hasil, k)
        self.assertEqual(self.kunci_baris(1), "lama")

    def test_lebih_dari_satu_cocok_tidak_digabung(self):
        self.isi((1, "a", "Aplikasi", 2021, "EC001"), (2, "b", "Aplikasi", 2021, "EC002"))
        k, hasil = self.pakai("Aplikasi", 2021, None)
        self.assertEqual(hasil, k)

    def test_kunci_yang_sudah_ada_dipakai_apa_adanya(self):
        k = loader.kunci_iprs("EC001", "Aplikasi", 2021)
        self.isi((1, k, "Aplikasi", 2021, "EC001"), (2, "b", "Aplikasi", 2021, None))
        _, hasil = self.pakai("Aplikasi", 2021, "EC001")
        self.assertEqual(hasil, k)
        self.assertEqual(self.kunci_baris(2), "b")


if __name__ == "__main__":
    unittest.main()
