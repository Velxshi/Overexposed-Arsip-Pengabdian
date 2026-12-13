// TC-03-AUT-03 & TC-03-AUT-04 (Tester: sannhaq): Proteksi rute RBAC ke /akses-ditolak dan persetujuan (Terima) validasi arsip oleh Kaprodi.
describe('TC-03-AUT-03 & TC-03-AUT-04 Proteksi rute RBAC dan persetujuan validasi arsip Kaprodi', () => {
  it('mengarahkan Staff Kaprodi ke /akses-ditolak saat membuka halaman Validasi Arsip', () => {
    cy.loginSSO('staffKaprodi')
    cy.visit('/arsip/validasi', { failOnStatusCode: false })
    cy.contains('403 Akses Ditolak').should('be.visible')
  })

  it('mengarahkan Dosen ke /akses-ditolak saat membuka Kategori Arsip, Log Aktivitas, atau Halaman Dosen', () => {
    cy.loginSSO('dosenA')

    for (const ruteTerlarang of ['/arsip/kategori', '/arsip/log', '/tridharma/dosen']) {
      cy.visit(ruteTerlarang, { failOnStatusCode: false })
      cy.contains('403 Akses Ditolak').should('be.visible')
    }
  })

  it('Kaprodi dapat menyetujui (Terima) arsip Pending hingga berpindah ke tab Diterima', () => {
    const stamp = Date.now()
    const judulUji = `TEST-CYPRESS Terima ${stamp}`
    const nomorUji = `TC-ACC-${stamp}`

    // Buat arsip uji dengan tanggal lampau agar setelah disetujui Kaprodi dapat langsung dibersihkan.
    cy.loginSSO('staffKaprodi')
    cy.request('GET', '/api/arsip/kategori?page=1&pageSize=5').then((katRes) => {
      const kategoriId = katRes.body?.items?.[0]?.id
      expect(kategoriId, 'minimal satu kategori tersedia').to.exist

      cy.request('POST', '/api/arsip', {
        nomor_arsip: nomorUji,
        nomor_surat: 'SRT/ACC/001',
        judul: judulUji,
        kategori_id: kategoriId,
        tanggal_arsip: '2005-01-15',
        link_berkas: 'https://example.com/acc-berkas.pdf',
      }).then((buatRes) => {
        expect(buatRes.status).to.eq(201)
        const arsipId = buatRes.body?.data?.id

        cy.loginSSO('kaprodi')
        cy.visit(`/arsip/validasi?status=Pending&search=${encodeURIComponent(judulUji)}`)
        cy.get(`button[aria-label="Terima arsip ${judulUji}"]`, { timeout: 10000 }).click()

        cy.contains('[role="dialog"]', 'Terima Validasi Arsip').within(() => {
          cy.contains('button', 'Konfirmasi Terima').click()
        })
        cy.contains('[role="dialog"]', 'Terima Validasi Arsip').should('not.exist')

        cy.visit(`/arsip/validasi?status=Diterima&search=${encodeURIComponent(judulUji)}`)
        cy.contains('td', judulUji).should('be.visible')

        // Cleanup arsip uji oleh Staff Kaprodi.
        cy.loginSSO('staffKaprodi')
        if (arsipId) {
          cy.request('DELETE', `/api/arsip/${arsipId}`).its('status').should('eq', 200)
        }
      })
    })
  })
})
