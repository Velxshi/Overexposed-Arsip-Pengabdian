// TC-S06: Akses publik tridarma tanpa login (read-only).
describe('TC-S06 Akses publik tridarma tanpa login', () => {
  const halaman = ['/tridharma', '/tridharma/hki', '/tridharma/buku']

  halaman.forEach((url) => {
    it(`${url} bisa dibuka tanpa login dan read-only`, () => {
      cy.visit(url)
      cy.url().should('include', url)

      // Data publik tampil: judul halaman dan daftar/kartu statistik terlihat.
      cy.get('h1').should('be.visible')
      cy.get('main').should('be.visible')

      // Tombol aksi tidak ada. Dicek sebagai tombol atau tautan, bukan teks biasa,
      // supaya kalimat seperti "Tambahkan data..." di keterangan tidak ikut dihitung.
      cy.get('a, button')
        .filter((_, el) => /^(tambah|edit|hapus)/i.test(el.textContent?.trim() ?? '') || /^(Edit|Hapus) /.test(el.getAttribute('aria-label') ?? ''))
        .should('have.length', 0)
    })
  })
})
