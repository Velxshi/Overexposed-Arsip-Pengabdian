// TC-04-AUT-05 (Tester: anandaalya0512 / Alya): CRUD Mata Kuliah oleh Staff Kaprodi dan pemisahan hak akses Pengajaran per peran.
describe('TC-04-AUT-05 CRUD Mata Kuliah dan pemisahan hak akses sub-modul Pengajaran', () => {
  it('Dosen hanya dapat melihat daftar Mata Kuliah tanpa tombol Tambah dan ditolak mengakses formulirnya', () => {
    cy.loginSSO('dosenA')
    cy.visit('/tridharma/pengajaran/matkul')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('h1').should('contain', 'Mata Kuliah')
    cy.contains('a, button', 'Tambah Mata Kuliah').should('not.exist')

    cy.visit('/tridharma/pengajaran/matkul/formulir', { failOnStatusCode: false })
    cy.url().should('include', '/akses-ditolak')
  })

  it('Staff Kaprodi dapat menambah dan menghapus Mata Kuliah, tetapi hanya read-only di daftar Kelas', () => {
    const suffix = String(Date.now()).slice(-5)
    const kodeMatkul = `TST${suffix}`
    const namaMatkul = `TEST-CYPRESS Matkul ${suffix}`

    cy.loginSSO('staffKaprodi')
    cy.visit('/tridharma/pengajaran/matkul/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="kode"]').type(kodeMatkul)
    cy.get('input[name="nama"]').type(namaMatkul)
    cy.get('input[name="sks"]').type('3')
    cy.contains('button[type="submit"]', 'Simpan Mata Kuliah').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/pengajaran/matkul')
    cy.contains('td', namaMatkul).should('be.visible')

    cy.get(`button[aria-label="Hapus mata kuliah: ${kodeMatkul} - ${namaMatkul}"]`).click()
    cy.get('dialog[open]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains('td', namaMatkul, { timeout: 10000 }).should('not.exist')

    // Staff Kaprodi melihat halaman Kelas tanpa tombol Tambah Kelas.
    cy.visit('/tridharma/pengajaran')
    cy.contains('a, button', /Tambah Kelas/i).should('not.exist')
  })
})
