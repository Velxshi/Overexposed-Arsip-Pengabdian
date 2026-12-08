// TC-S02: Tambah arsip, lalu cek status Pending di detail.
// Menulis data: beri judul berawalan TEST-CYPRESS agar mudah dicari dan dihapus.
describe('TC-S02 Tambah arsip dan status awal Pending', () => {
  it('arsip baru muncul di daftar dengan status Pending', () => {
    cy.loginSSO('staffKaprodi')
    const judul = `TEST-CYPRESS ${Date.now()}`
    const nomor = `TC-${Date.now()}`

    cy.visit('/arsip/daftar')
    // Kalau sesi tidak aktif, aplikasi mengarahkan ke SSO. Pengecekan ini membuat penyebabnya terlihat.
    cy.location('host').should('eq', 'localhost:3000')
    cy.contains('a, button', /Tambah Arsip/).click()
    cy.url().should('include', '/arsip/daftar/formulir')

    // Label diambil dari formulir arsip. Sesuaikan jika label berbeda.
    // Nama field di formulirarsipform.tsx memakai camelCase.
    cy.get('input[name="nomorArsip"]').type(nomor)
    cy.get('input[name="nomorSurat"]').type('SRT/TEST/001')
    cy.get('input[name="judul"]').type(judul)
    // Ada dua select dengan name yang sama di halaman (tampilan desktop dan mobile). Ambil yang terlihat.
    cy.get('select[name="kategoriId"]:visible').select(1)
    cy.get('input[name="tanggalArsip"]').type('2026-12-01')
    cy.get('input[name="linkBerkas"]').type('https://example.com/berkas.pdf')
    cy.contains('button[type="submit"]', 'Simpan Arsip').click()

    // Setelah simpan, formulir pindah ke daftar (router.push). Kalau gagal, pesan error dari server tampil di form.
    cy.location('pathname', { timeout: 15000 }).should((path) => {
      expect(path, 'pesan error form jika ada').to.eq('/arsip/daftar')
    })
    cy.contains('td', judul, { timeout: 15000 }).should('be.visible')

    // Tombol detail adalah tautan dengan aria-label "Lihat <judul>".
    cy.get(`a[aria-label="Lihat ${judul}"]`).click()
    // Badge status validasi untuk status Pending bertuliskan "Menunggu Validasi".
    cy.contains('Menunggu Validasi').should('be.visible')
    cy.contains('a', /berkas digital|buka berkas/i).should('have.attr', 'href', 'https://example.com/berkas.pdf')
  })
})
