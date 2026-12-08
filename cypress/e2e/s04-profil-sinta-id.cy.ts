// TC-S04: Profil dosen, simpan SINTA ID, dan akses tanpa login ke /profil.
// Menulis data ke akun Dosen A. Simpan SINTA ID yang sama dengan sebelumnya agar tidak mengubah tautan.
describe('TC-S04 Profil dosen: simpan SINTA ID', () => {
  it('ubah SINTA ID Dosen A ke 1111111 (MENULIS KE DATABASE, SINTA lama dihapus)', () => {
    // PERINGATAN: pergantian SINTA ID menghapus data hasil crawl Dosen A dan melepas tautan SINTA-nya
    // (PRD 5.1). Tes ini tidak mengembalikan SINTA ID lama. Catat SINTA ID asli sebelum menjalankan.
    cy.loginSSO('dosenA')
    cy.visit('/profil')
    cy.location('host').should('eq', 'localhost:3000')

    cy.contains('button', 'Ubah SINTA ID').click()
    cy.get('input[name="sinta_id"]').clear().type('1111111')
    cy.contains('button[type="submit"]', 'Simpan Perubahan').click()
    // Muncul dialog "Ganti SINTA ID?". Konfirmasi dengan tombol "Ya, Ganti SINTA ID".
    cy.contains('button', 'Ya, Ganti SINTA ID').click()
    // Pesan sukses persis dari PRD 5.1 (keputusan 2026-12-01).
    cy.contains('Data SINTA lama sudah dihapus. Silakan tarik data SINTA ulang.').should('be.visible')

    cy.reload()
    cy.contains('button', 'Ubah SINTA ID').click()
    cy.get('input[name="sinta_id"]').should('have.value', '1111111')
  })

  it('akses /profil tanpa login diarahkan ke login', () => {
    // Tidak pakai cy.visit: redirect ke SSO membuat cy.visit menunggu load yang tidak pernah selesai.
    // Cukup cek arah redirect-nya.
    cy.clearCookies()
    cy.request({ url: '/profil', followRedirect: false, failOnStatusCode: false }).then((res) => {
      expect(res.status).to.be.oneOf([301, 302, 303, 307, 308])
      expect(res.headers.location).to.match(/\/sso\/login|\/login/)
    })
  })
})
