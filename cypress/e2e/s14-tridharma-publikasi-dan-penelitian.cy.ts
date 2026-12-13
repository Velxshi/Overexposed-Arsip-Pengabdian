// TC-04-AUT-03 & TC-04-AUT-04 (Tester: anandaalya0512 / Alya): CRUD Publikasi (kuartil & akreditasi) dan validasi daftar tim Penelitian.
describe('TC-04-AUT-03 & TC-04-AUT-04 CRUD Publikasi dan validasi tim Penelitian', () => {
  beforeEach(() => {
    cy.loginSSO('dosenA')
  })

  it('menyimpan publikasi dengan Kuartil dan Akreditasi SINTA, membuka halaman detail, lalu menghapusnya', () => {
    const judulPub = `TEST-CYPRESS Publikasi ${Date.now()}`

    cy.visit('/tridharma/publikasi/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    cy.get('input[name="judul"]').type(judulPub)
    cy.get('input[name="tahun"]').type('2025')
    cy.get('input[name="jurnal"]').type('Jurnal Rekayasa Sistem')
    cy.get('select[name="jenis"]').select('Jurnal')
    cy.get('select[name="kuartil"]').select('Q2')
    cy.get('select[name="akreditasi"]').select('Sinta 2')
    cy.get('input[name="penerbit"]').type('UPI Press')
    cy.contains('button[type="submit"]', 'Simpan Publikasi').click()

    cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/publikasi')
    cy.contains(judulPub).should('be.visible')

    // Hapus lewat tombol aksi baris tabel dan konfirmasi dialog.
    cy.get(`button[aria-label="Hapus publikasi: ${judulPub}"]`).click()
    cy.get('dialog[open]').within(() => {
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains(judulPub, { timeout: 10000 }).should('not.exist')
  })

  it('menolak penelitian bila nama dosen yang login dihapus dari tim, dan menerima saat nama sendiri tercantum', () => {
    const judulRiset = `TEST-CYPRESS Penelitian ${Date.now()}`

    cy.visit('/tridharma/penelitian/formulir')
    cy.location('host').should('eq', 'localhost:3000')

    // Simpan nilai awal penulis yang otomatis terisi nama dosen login.
    cy.get('input[name="penulis"]')
      .invoke('val')
      .then((namaAwal) => {
        const timValid = `${String(namaAwal ?? '').replace(/;\s*$/, '')}; Anggota Riset Uji`

        cy.get('input[name="judul"]').type(judulRiset)
        cy.get('input[name="tahun"]').type('2025')
        cy.get('input[name="skema"]').type('Penelitian Terapan')
        cy.get('input[name="sumberDana"]').type('LPPM UPI')
        cy.get('input[name="dana"]').type('25000000')

        // Ganti tim tanpa menyertakan nama dosen yang login -> wajib ditolak 400.
        cy.get('input[name="penulis"]').clear().type('Dosen Lain Saja')
        cy.contains('button[type="submit"]', 'Simpan Penelitian').click()
        cy.contains('[role="alertdialog"]', 'Gagal menyimpan penelitian').within(() => {
          cy.contains('Nama kamu harus ada di daftar tim').should('be.visible')
          cy.contains('button', 'Tutup').click()
        })

        // Kembalikan nama dosen yang login ke daftar tim lalu simpan.
        cy.get('input[name="penulis"]').clear().type(timValid)
        cy.contains('button[type="submit"]', 'Simpan Penelitian').click()

        cy.location('pathname', { timeout: 15000 }).should('eq', '/tridharma/penelitian')
        cy.contains(judulRiset).should('be.visible')

        // Cleanup data penelitian uji.
        cy.get(`button[aria-label="Hapus penelitian: ${judulRiset}"]`).click()
        cy.get('dialog[open]').within(() => {
          cy.contains('button', /^Hapus$/).click()
        })
        cy.contains(judulRiset, { timeout: 10000 }).should('not.exist')
      })
  })
})
