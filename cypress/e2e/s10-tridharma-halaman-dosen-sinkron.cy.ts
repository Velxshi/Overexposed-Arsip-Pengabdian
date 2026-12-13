// TC-02-AUT-02 & TC-02-AUT-03 (Tester: Zidikromi): Halaman /tridharma/dosen, kesiapan server crawler, dan aturan sinkron 7 hari.
describe('TC-02-AUT-02 & TC-02-AUT-03 Halaman Dosen dan kontrol sinkronisasi SINTA', () => {
  it('Kaprodi hanya dapat melihat daftar dosen dengan tombol tarik data nonaktif', () => {
    cy.loginSSO('kaprodi')
    cy.visit('/tridharma/dosen')
    cy.location('host').should('eq', 'localhost:3000')

    cy.contains('Total Dosen').should('be.visible')
    cy.contains('Anda hanya dapat melihat. Penarikan data dosen dilakukan oleh Staff Kaprodi.').should('be.visible')
    cy.contains('button', 'Tarik Data Semua Dosen').should('be.disabled')
  })

  it('Staff Kaprodi melihat status warm-up crawler dan dialog konfirmasi sinkron semua dosen dengan aturan 7 hari', () => {
    cy.loginSSO('staffKaprodi')

    // Stub health dan sinkron agar tes E2E tidak memicu crawling nyata ke SINTA publik.
    cy.intercept('GET', '/api/crawler/health', {
      statusCode: 200,
      body: { status: 'ok' },
    }).as('crawlerHealth')

    cy.intercept('POST', '/api/staff-kaprodi/sinkron', {
      statusCode: 200,
      body: {
        message: 'Tidak ada dosen yang perlu disinkron (aturan 7 hari)',
        data: { diproses: [], dilewati: [] },
      },
    }).as('sinkronSemua')

    cy.visit('/tridharma/dosen')
    cy.wait('@crawlerHealth')

    cy.contains('button', 'Tarik Data Semua Dosen').should('not.be.disabled').click()
    cy.get('dialog[open]').within(() => {
      cy.contains('Tarik data semua dosen?').should('be.visible')
      cy.contains('7 hari terakhir akan dilewati').should('be.visible')
      cy.contains('button', 'Ya, tarik semua').click()
    })

    cy.wait('@sinkronSemua')
    cy.contains('Tidak ada dosen yang perlu disinkron (aturan 7 hari)').should('be.visible')
  })
})
