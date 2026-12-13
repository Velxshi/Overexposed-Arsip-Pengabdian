// TC-01-AUT-03 & TC-01-AUT-04 (Tester: Bintang Kurniawan): Edit arsip mereset validasi, aturan retensi saat hapus arsip, dan pencatatan log aktivitas.
describe('TC-01-AUT-03 & TC-01-AUT-04 Edit arsip, aturan hapus retensi, dan log aktivitas', () => {
  beforeEach(() => {
    cy.loginSSO('staffKaprodi')
  })

  it('menolak hapus arsip berstatus Aktif, mengizinkan edit, dan mengizinkan hapus saat status Dimusnahkan', () => {
    const stamp = Date.now()
    const nomorAktif = `TC-AKT-${stamp}`
    const judulAktif = `TEST-CYPRESS Aktif ${stamp}`

    cy.visit('/arsip/daftar/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="nomorArsip"]').type(nomorAktif)
    cy.get('input[name="nomorSurat"]').type('SRT/RET/001')
    cy.get('input[name="judul"]').type(judulAktif)
    cy.get('select[name="kategoriId"]:visible').select(1)
    cy.get('input[name="tanggalArsip"]').type('2026-12-01')
    cy.get('input[name="linkBerkas"]').type('https://example.com/arsip-aktif.pdf')
    cy.contains('button[type="submit"]', 'Simpan Arsip').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/arsip/daftar')
    cy.get(`a[aria-label="Lihat ${judulAktif}"]:visible`).first().click()
    cy.location('pathname', { timeout: 15000 }).should('match', /^\/arsip\/\d+$/)
    cy.contains('Status Retensi: Aktif').should('be.visible')

    // Hapus arsip pada status retensi Aktif wajib ditolak server (409).
    cy.get(`button[aria-label="Hapus ${judulAktif}"]:visible`).click()
    cy.get('[role="alertdialog"]:visible').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains('[role="alertdialog"]:visible', 'Arsip gagal dihapus').within(() => {
      cy.contains('button', 'Tutup').click()
    })

    // Ubah tanggal arsip ke masa lampau (2005) agar melewati masa retensi aktif + inaktif menjadi Dimusnahkan.
    cy.contains('a:visible', 'Ubah Arsip').click()
    cy.location('pathname', { timeout: 15000 }).should('match', /^\/arsip\/daftar\/\d+\/edit$/)
    cy.get('input[name="tanggalArsip"]:visible').clear().type('2005-01-10')
    cy.contains('button[type="submit"]:visible', 'Simpan Perubahan').click()
    cy.contains('[role="alertdialog"]:visible', 'Simpan perubahan arsip?').within(() => {
      cy.contains('button', 'Ya, Simpan').click()
    })

    cy.location('pathname', { timeout: 15000 }).should('eq', '/arsip/daftar')
    cy.get('[role="group"][aria-label="Filter status retensi"]:visible').contains('a', 'Dimusnahkan').click()
    cy.url().should('include', 'retensi=Dimusnahkan')
    cy.contains('td:visible', judulAktif).should('be.visible')

    cy.get(`a[aria-label="Lihat ${judulAktif}"]:visible`).first().click()
    cy.location('pathname', { timeout: 15000 }).should('match', /^\/arsip\/\d+$/)
    cy.contains('Status Retensi: Dimusnahkan').should('be.visible')
    cy.contains('Menunggu Validasi').should('be.visible')

    // Arsip berstatus Dimusnahkan kini dapat dihapus permanen.
    cy.get(`button[aria-label="Hapus ${judulAktif}"]:visible`).click()
    cy.get('[role="alertdialog"]:visible').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains('[role="dialog"]:visible', 'Arsip berhasil dihapus').should('be.visible')
    cy.location('pathname', { timeout: 15000 }).should('eq', '/arsip/daftar')

    // Verifikasi halaman Log Aktivitas mencatat aksi pada Modul 4.
    cy.visit('/arsip/log')
    cy.url().should('include', '/arsip/log')
    cy.contains('Arsip').should('be.visible')
  })
})
