// TC-S05: Validasi judul berkas yang berisi URL, dan peringatan hapus kelas.
// Menulis data ke Dosen A. Judul kelas dan berkas diberi awalan TEST-CYPRESS.
describe('TC-S05 Pengajaran: judul berkas dan peringatan hapus kelas', () => {
  const tanda = `TEST-CYPRESS ${Date.now()}`

  beforeEach(() => {
    cy.loginSSO('dosenA')
  })

  it('judul berkas berisi URL ditolak, judul biasa diterima, dan hapus kelas memberi peringatan', () => {
    cy.visit('/tridharma/pengajaran/kelas/formulir')
    cy.get('select[name="matkul_id"]').select(1)
    cy.get('input[name="tahun_ajaran"]').clear().type('2099/2100')
    cy.get('select[name="semester"]').select('Ganjil')

    cy.contains('button', /Tambah Berkas Lain|Tambah Berkas/).click()
    cy.get('[aria-label^="Jenis berkas"]').last().select('RPS')
    cy.get('[aria-label^="Judul berkas"]').last().type('https://spam.com')
    cy.get('[aria-label^="Link berkas"]').last().type('https://example.com/rps.pdf')

    cy.contains('button', /Simpan/).click()
    cy.contains('tidak boleh berisi tautan atau URL').should('be.visible')

    // Ubah judul menjadi judul yang valid, lalu simpan.
    cy.get('[aria-label^="Judul berkas"]').last().clear().type('RPS Pertemuan 1')
    cy.contains('button', /Simpan/).click()
    cy.url().should('match', /\/tridharma\/pengajaran\/kelas\/\d+/)
    cy.contains('RPS Pertemuan 1').should('be.visible')

    // Cleanup: hapus kelas uji beserta berkasnya. Kalau tidak dihapus, run berikutnya
    // gagal karena kelas dengan matkul, dosen, tahun, dan semester yang sama sudah ada.
    cy.visit('/tridharma/pengajaran')
    cy.get('tbody tr').contains('td', '2099/2100').parents('tr').within(() => {
      cy.get('[aria-label^="Hapus kelas:"]').click()
    })
    // Dialog hapus: peringatan harus menyebut berkas ikut terhapus, lalu konfirmasi.
    cy.get('dialog[open]').within(() => {
      cy.contains(/berkas.*ikut terhapus|ikut terhapus.*berkas/i).should('be.visible')
      cy.contains('button', /^Hapus$/).click()
    })
    cy.contains('td', '2099/2100').should('not.exist')
  })
})
