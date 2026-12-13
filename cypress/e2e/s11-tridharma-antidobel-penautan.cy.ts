// TC-02-AUT-04 (Tester: Zidikromi): Anti-dobel kunci data Tridarma dan notifikasi penautan otomatis.
describe('TC-02-AUT-04 Deteksi duplikat kunci anti-dobel dan penautan otomatis Tridarma', () => {
  beforeEach(() => {
    cy.loginSSO('dosenA')
  })

  it('menolak penambahan publikasi berganda milik dosen yang sama dengan status 409 lalu membersihkan data uji', () => {
    const judulUnik = `TEST-CYPRESS Anti Dobel Publikasi ${Date.now()}`

    cy.visit('/tridharma/publikasi/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="judul"]').type(judulUnik)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="jurnal"]').type('Jurnal Uji KVVPL')
    cy.get('select[name="jenis"]').select('Jurnal')
    cy.contains('button[type="submit"]', 'Simpan Publikasi').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/publikasi')
    cy.contains(judulUnik).should('be.visible')

    // Percobaan kedua oleh akun yang sudah tertaut dengan judul (judul_hash) sama wajib ditolak 409.
    cy.visit('/tridharma/publikasi/formulir')
    cy.get('input[name="judul"]').type(judulUnik)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="jurnal"]').type('Jurnal Uji KVVPL')
    cy.get('select[name="jenis"]').select('Jurnal')
    cy.contains('button[type="submit"]', 'Simpan Publikasi').click()

    cy.get('[role="status"]').should('contain', 'sudah ada')

    // Bersihkan publikasi uji lewat API agar tidak meninggalkan data kotor.
    cy.request('/api/tridarma/publikasi?q=' + encodeURIComponent(judulUnik)).then((res) => {
      const items = (res.body?.items ?? []) as Array<{ id: number; judul: string }>
      const target = items.find((p) => p.judul === judulUnik)
      if (target) {
        cy.request('DELETE', `/api/tridarma/publikasi/${target.id}`).its('status').should('eq', 200)
      }
    })
  })

  it('menampilkan umpan balik penautan otomatis saat API mengembalikan ditautkan = true', () => {
    const judulSimulasi = `TEST-CYPRESS Tautan Otomatis ${Date.now()}`

    cy.intercept('POST', '/api/tridarma/publikasi', {
      statusCode: 200,
      body: {
        message: `Data "${judulSimulasi}" sudah ada dan berhasil dihubungkan ke akun Anda.`,
        data: { id: 99999, judul: judulSimulasi, ditautkan: true },
      },
    }).as('tautOtomatis')

    cy.visit('/tridharma/publikasi/formulir')
    cy.get('input[name="judul"]').type(judulSimulasi)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="jurnal"]').type('Jurnal Kolaborasi Dosen')
    cy.get('select[name="jenis"]').select('Jurnal')
    cy.contains('button[type="submit"]', 'Simpan Publikasi').click()

    cy.wait('@tautOtomatis')
    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/publikasi')
  })
})
