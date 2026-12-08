"""backfill_anggota menjalankan SQL aslinya di SQLite (butuh SQLite 3.33 untuk UPDATE ... FROM)."""

import os
import sqlite3
import sys
import unittest
from contextlib import contextmanager

os.environ.setdefault("DATABASE_URL", "postgresql://tes")
os.environ.setdefault("INTERNAL_KEY", "tes")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))

import loader  # noqa: E402


class KoneksiSqlite:
    def __init__(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript(
            """
            CREATE TABLE dosen (id INTEGER PRIMARY KEY, nama_normal TEXT);
            CREATE TABLE kegiatan_anggota (nama_normal TEXT, dosen_id INTEGER);
            """
        )

    @contextmanager
    def cursor(self):
        cur = self.db.cursor()
        try:
            yield cur
        finally:
            cur.close()

    def commit(self):
        self.db.commit()


class BackfillAnggotaTest(unittest.TestCase):
    def sambung(self, dosen, anggota):
        conn = KoneksiSqlite()
        conn.db.executemany("INSERT INTO dosen VALUES (?, ?)", dosen)
        conn.db.executemany("INSERT INTO kegiatan_anggota VALUES (?, ?)", anggota)
        loader.backfill_anggota(conn)
        return dict(conn.db.execute("SELECT nama_normal, dosen_id FROM kegiatan_anggota"))

    def test_nama_cocok_satu_dosen_disambungkan(self):
        self.assertEqual(self.sambung([(1, "budi santoso")], [("budi santoso", None)]), {"budi santoso": 1})

    def test_nama_kembar_tidak_disambungkan(self):
        hasil = self.sambung(
            [(1, "budi santoso"), (2, "budi santoso"), (3, "siti aminah")],
            [("budi santoso", None), ("siti aminah", None)],
        )
        self.assertEqual(hasil, {"budi santoso": None, "siti aminah": 3})

    def test_tautan_yang_sudah_ada_tidak_diubah(self):
        self.assertEqual(self.sambung([(1, "budi santoso")], [("budi santoso", 9)]), {"budi santoso": 9})

    def test_nama_kosong_tidak_disambungkan(self):
        self.assertEqual(self.sambung([(1, ""), (2, None)], [("", None)]), {"": None})


if __name__ == "__main__":
    unittest.main()
