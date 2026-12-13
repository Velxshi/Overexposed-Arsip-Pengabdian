// TC-05-AUT-04 & TC-05-AUT-05 (Tester: aylaputri / Ayla): CRUD HKI (status otomatis Diterima) dan CRUD Buku manual.
describe('TC-05-AUT-04 & TC-05-AUT-05 CRUD HKI dan Buku Tridharma', () => {
  beforeEach(() => {
    cy.loginSSO('dosenA')
  })

  it('menambah HKI manual dengan status otomatis Diterima lalu menghapus data uji', () => {
    const stamp = Date.now()
    const judulHki = `TEST-CYPRESS HKI ${stamp}`
    const nomorPermohonan = `EC-TEST-${stamp}`

    cy.visit('/tridharma/hki/tambah')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="judul"]').type(judulHki)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('select[name="jenis"]').select(1)
    cy.get('input[name="nomor_permohonan"]').type(nomorPermohonan)
    cy.get('input[name="pemegang"]').type('Universitas Pendidikan Indonesia')
    cy.contains('button[type="submit"]', 'Simpan HKI').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/hki')
    cy.contains('tr', judulHki).within(() => {
      cy.contains('Diterima').should('be.visible')
    })

    cy.get(`button[aria-label="Hapus HKI: ${judulHki}"]`).click()
    cy.get('dialog[open]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains(judulHki, { timeout: 10000 }).should('not.exist')
  })

  it('menambah Buku manual lengkap dengan ISBN dan Tempat Terbit lalu menghapus data uji', () => {
    const stamp = Date.now()
    const judulBuku = `TEST-CYPRESS Buku ${stamp}`
    const isbnUji = `978623${String(stamp).slice(-7)}`

    cy.visit('/tridharma/buku/tambah')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="judul"]').type(judulBuku)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="penerbit"]').type('UPI Press')
    cy.get('input[name="isbn"]').type(isbnUji)
    cy.get('select[name="jenis"]').select(1)
    cy.get('input[name="tempat_terbit"]').type('Bandung')
    cy.contains('button[type="submit"]', 'Simpan Buku').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/buku')
    cy.contains(judulBuku).should('be.visible')

    cy.get(`button[aria-label="Hapus buku: ${judulBuku}"]`).click()
    cy.get('dialog[open]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains(judulBuku, { timeout: 10000 }).should('not.exist')
  })
})
