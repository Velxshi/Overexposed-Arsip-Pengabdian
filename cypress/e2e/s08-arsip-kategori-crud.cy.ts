// TC-01-AUT-02 (Tester: Bintang Kurniawan): Validasi kode kategori, tambah kategori, blokir hapus kategori terpakai, dan hapus kategori kosong.
describe('TC-01-AUT-02 CRUD dan aturan hapus kategori arsip', () => {
  const hurufAcak = () =>
    Array.from({ length: 3 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('')

  beforeEach(() => {
    cy.loginSSO('staffKaprodi')
  })

  it('menolak kode kategori dengan angka, menyimpan kode huruf valid, dan dapat menghapus kategori kosong', () => {
    // Awalan AA dipakai agar urutan abjad kode berada di halaman pertama tabel kategori (pageSize = 6).
    const kodeValid = `AA${hurufAcak()}`
    const namaKategori = `TEST-CYPRESS Kategori ${kodeValid}`

    cy.visit('/arsip/kategori/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="kode"]').type('KD12')
    cy.get('input[name="nama"]').type(namaKategori)
    cy.get('input[name="retensiAktif"]').type('2')
    cy.get('input[name="retensiInaktif"]').type('3')
    cy.contains('button[type="submit"]', 'Simpan Kategori').click()

    cy.contains('[role="alertdialog"]', 'Gagal menyimpan kategori').within(() => {
      cy.contains('button', 'Tutup').click()
    })

    cy.get('input[name="kode"]').clear().type(kodeValid)
    cy.contains('button[type="submit"]', 'Simpan Kategori').click()

    cy.contains('[role="dialog"]', 'Kategori berhasil disimpan.').should('be.visible')
    cy.location('pathname', { timeout: 15000 }).should('eq', '/arsip/kategori')
    cy.contains('td', namaKategori).should('be.visible')

    cy.get(`button[aria-label="Hapus ${namaKategori}"]`).click()
    cy.get('[role="alertdialog"]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains('Kategori berhasil dihapus').should('be.visible')
    cy.contains('td', namaKategori).should('not.exist')
  })

  it('menolak penghapusan kategori yang masih dipakai oleh arsip (HTTP 409)', () => {
    cy.request('/api/arsip/kategori?page=1&pageSize=20').then((res) => {
      expect(res.status).to.eq(200)
      const items = (res.body?.items ?? []) as Array<{
        id: number
        nama: string
        jumlah_arsip?: number
        jumlahArsip?: number
      }>
      const terpakai = items.find((k) => (k.jumlah_arsip ?? k.jumlahArsip ?? 0) > 0)

      if (!terpakai) {
        cy.log('Belum ada kategori yang memiliki arsip aktif di database uji')
        return
      }

      cy.request({
        method: 'DELETE',
        url: `/api/arsip/kategori/${terpakai.id}`,
        failOnStatusCode: false,
      }).then((delRes) => {
        expect(delRes.status).to.eq(409)
        expect(delRes.body?.message).to.be.a('string').and.not.be.empty
      })
    })
  })
})
