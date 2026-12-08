// TC-S07: Tombol aksi tidak tampil saat Dosen A melihat data Dosen B.
// Dosen A = Iqbal (id 1), Dosen B = Indira (id 47). Lihat cypress.env.json.
describe('TC-S07 Isolasi tombol aksi saat melihat dosen lain', () => {
  let dosenA: { id: number; nama: string }
  let dosenB: { id: number; nama: string }

  before(() => {
    cy.env(['dosenA', 'dosenB']).then((data) => {
      dosenA = data.dosenA
      dosenB = data.dosenB
    })
  })

  beforeEach(() => {
    cy.loginSSO('dosenA')
  })

  it('tidak ada tombol Tambah di halaman data dosen lain', () => {
    cy.visit(`/tridharma/publikasi?dosen=${dosenB.id}`)
    cy.get('h1').should('be.visible')
    cy.contains('a, button', /^Tambah/).should('not.exist')
  })

  it('Edit dan Hapus hanya muncul di baris yang tertaut ke Dosen A', () => {
    cy.visit(`/tridharma/publikasi?dosen=${dosenB.id}`)
    cy.get('tbody tr').should('have.length.greaterThan', 0)

    // Tombol hanya boleh ada di baris yang juga tertaut ke Dosen A (nama Iqbal tercantum di baris itu).
    // Baris lain tidak boleh punya tombol Edit atau Hapus.
    const namaKeyword = dosenA.nama.split(' ').find((k) => k.length > 3) ?? dosenA.nama
    cy.get('tbody tr').each(($tr) => {
      const adaTombol = $tr.find('[aria-label^="Edit "], [aria-label^="Hapus "]').length > 0
      if (adaTombol) {
        cy.wrap($tr).invoke('text').should('match', new RegExp(namaKeyword, 'i'))
      }
    })
  })
})
