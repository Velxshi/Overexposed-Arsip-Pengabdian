// TC-S03: Validasi arsip oleh Kaprodi (penolakan wajib catatan).
// MENULIS DATA: menolak arsip. Hanya arsip berjudul TEST-CYPRESS (dibuat TC-S02) yang dipilih.
describe('TC-S03 Validasi arsip oleh Kaprodi', () => {
  beforeEach(() => {
    cy.loginSSO('kaprodi')
  })

  it('tolak tanpa catatan ditolak dengan pesan, lalu dengan catatan arsip berpindah ke Ditolak', () => {
    // Saring langsung ke arsip test (parameter pencarian halaman validasi: "search").
    cy.visit('/arsip/validasi?status=Pending&search=TEST-CYPRESS')
    cy.location('host').should('eq', 'localhost:3000')

    // Tombol tolak di baris tabel: aria-label "Tolak arsip <judul>".
    // Kalau tidak ada hasil, berarti belum ada arsip TEST-CYPRESS yang Pending (jalankan S02 dulu).
    cy.get('button[aria-label^="Tolak arsip TEST-CYPRESS"]', { timeout: 10000 }).first().then(($btn) => {
      const judul = ($btn.attr('aria-label') ?? '').replace(/^Tolak arsip /, '')
      cy.wrap($btn).click()

      // Ada dialog versi mobile yang tidak dipakai. Ambil dialog yang berjudul "Tolak Validasi Arsip".
      cy.contains('[role="dialog"]', 'Tolak Validasi Arsip').within(() => {
        cy.contains('button', 'Konfirmasi Tolak').click()
        cy.get('[role="alert"]').should('contain', 'Catatan penolakan wajib diisi')

        cy.get('textarea').type('Berkas tidak terbaca')
        cy.contains('button', 'Konfirmasi Tolak').click()
      })
      cy.contains('[role="dialog"]', 'Tolak Validasi Arsip').should('not.exist')

      // Arsip tidak lagi di tab Pending, dan muncul di tab Ditolak.
      cy.visit('/arsip/validasi?status=Ditolak')
      cy.contains('td', judul).should('be.visible')
    })
  })
})
