// TC-05-AUT-02 & TC-05-AUT-03 (Tester: aylaputri / Ayla): Skor dan Metrik SINTA per dosen di dashboard, CRUD Pengabdian, serta tombol Ekspor PDF/Excel.
describe('TC-05-AUT-02 & TC-05-AUT-03 Skor SINTA dashboard, CRUD Pengabdian, dan Ekspor data', () => {
  it('menampilkan bagian Skor dan Metrik SINTA saat satu dosen dipilih pada dashboard Tridharma', () => {
    cy.env(['dosenA']).then(({ dosenA }) => {
      cy.visit(`/tridharma?dosen=${dosenA.id}`)
      cy.get('h1').should('be.visible')
      cy.contains('h2', 'Skor dan Metrik SINTA').should('be.visible')
    })
  })

  it('menambah data Pengabdian beserta skema, memverifikasi tombol Ekspor PDF & Excel, lalu menghapus data uji', () => {
    const judulPkm = `TEST-CYPRESS Pengabdian ${Date.now()}`

    cy.loginSSO('dosenA')
    cy.visit('/tridharma/pengabdian/tambah')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="judul"]').type(judulPkm)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="skema"]').type('PkM Kemitraan Masyarakat')
    cy.get('input[name="sumberDana"]').type('RKAT Kampus UPI Cibiru')
    cy.get('input[name="dana"]').type('15000000')
    cy.contains('button[type="submit"]', 'Simpan Pengabdian').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/pengabdian')
    cy.contains(judulPkm).should('be.visible')

    // Tombol Ekspor PDF dan Ekspor Excel aktif saat terdapat minimal satu data pengabdian.
    cy.contains('button', 'Ekspor PDF').should('be.visible').and('not.be.disabled')
    cy.contains('button', 'Ekspor Excel').should('be.visible').and('not.be.disabled')

    // Cleanup data pengabdian uji.
    cy.get(`button[aria-label="Hapus pengabdian: ${judulPkm}"]`).click()
    cy.get('dialog[open]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains(judulPkm, { timeout: 10000 }).should('not.exist')
  })
})
