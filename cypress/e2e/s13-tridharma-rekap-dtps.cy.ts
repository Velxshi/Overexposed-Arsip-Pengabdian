// TC-03-AUT-05 (Tester: sannhaq): Halaman Rekap & Pengkategorian DTPS, perpindahan 4 tab, serta kontrol hak tulis per peran.
describe('TC-03-AUT-05 Rekapitulasi dan pengkategorian DTPS', () => {
  it('memblokir akses /tridharma/dtps tanpa login dan mengarahkan ke halaman login', () => {
    cy.clearCookies()
    cy.request({ url: '/tridharma/dtps', followRedirect: false, failOnStatusCode: false }).then((res) => {
      expect(res.status).to.be.oneOf([301, 302, 303, 307, 308])
      expect(res.headers.location).to.match(/\/sso\/login|\/login/)
    })
  })

  it('menampilkan tabel rekap DTPS dan navigasi keempat tab borang DTPS untuk Kaprodi', () => {
    cy.loginSSO('kaprodi')
    cy.visit('/tridharma/dtps')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('h1').should('be.visible')
    cy.get('nav[aria-label="Kategori borang DTPS"]').should('be.visible')

    const tabList = [
      { label: 'Publikasi Penelitian DTPS', param: 'tab=publikasi_penelitian' },
      { label: 'PkM DTPS', param: 'tab=pkm' },
      { label: 'Publikasi PkM DTPS', param: 'tab=publikasi_pkm' },
    ]

    tabList.forEach(({ label, param }) => {
      cy.get('nav[aria-label="Kategori borang DTPS"]').contains('a', label).click()
      cy.url().should('include', param)
      cy.get('nav[aria-label="Kategori borang DTPS"]')
        .contains('a', label)
        .should('have.attr', 'aria-current', 'page')
    })
  })

  it('menolak perubahan kategori DTPS oleh peran Dosen di tingkat API (HTTP 403)', () => {
    cy.loginSSO('dosenA')
    cy.request({
      method: 'PATCH',
      url: '/api/tridarma/dtps/kegiatan/1',
      body: { sumber_pembiayaan_dtps: 'perguruan_tinggi_mandiri' },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(403)
    })
  })
})
