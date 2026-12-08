/// <reference types="cypress" />

// Peran akun test. Isinya dibaca dari cypress.env.json (tidak di-commit).
type Peran = 'dosenA' | 'staffKaprodi' | 'kaprodi'

declare global {
  namespace Cypress {
    interface Chainable {
      /** Login lewat halaman SSO, sesinya disimpan dengan cy.session. */
      loginSSO(peran: Peran): Chainable<void>
    }
  }
}

Cypress.Commands.add('loginSSO', (peran: Peran) => {
  cy.env(['akun']).then(({ akun }) => {
    const kredensial = akun[peran]

    cy.session(
      ['sso', peran],
      () => {
        // Ambil URL SSO dari respons /sso/login tanpa mengikuti redirect.
        // Dengan ini state, PKCE, dan cookie sso_tx dibuat untuk login ini, dan origin SSO didapat otomatis.
        cy.request({ url: '/sso/login', followRedirect: false }).then((res) => {
          const ssoUrl: string = res.headers.location as string
          const ssoOrigin = new URL(ssoUrl).origin

          // Buka /login dulu agar origin utama (top) tetap localhost:3000.
          cy.visit('/login')

          // cy.request tidak meneruskan cookie ke browser, jadi nilai sso_tx diambil dari header
          // Set-Cookie lalu dipasang sendiri sebelum pindah ke SSO.
          const setCookie = ([] as string[]).concat(res.headers['set-cookie'] ?? [])
          const txRaw = setCookie.find((c) => c.startsWith('sso_tx='))
          expect(txRaw, 'header Set-Cookie sso_tx dari /sso/login').to.exist
          const txValue = txRaw!.split(';')[0].slice('sso_tx='.length)
          cy.setCookie('sso_tx', txValue, { path: '/', sameSite: 'lax', httpOnly: true })
          cy.getCookie('sso_tx').should('exist')

          cy.visit(ssoUrl)
          // Jalankan pengisian form dan klik Masuk di dalam cy.origin agar origin utama
          // tes tetap localhost:3000 saat SSO me-redirect kembali ke /auth/callback.
          cy.origin(
            ssoOrigin,
            { args: { username: kredensial.username, password: kredensial.password } },
            ({ username, password }) => {
              cy.get('input[name="identifier"]').type(username)
              cy.get('input[name="password"]').type(password, { log: false })
              cy.contains('button[type="submit"]', 'Masuk').click()
            },
          )
          // Setelah SSO selesai, browser kembali ke callback aplikasi di localhost.
          cy.location('host', { timeout: 20000 }).should('eq', 'localhost:3000')
        })
      },
      {
        validate() {
          cy.request('/api/me').its('status').should('eq', 200)
        },
      },
    )
    // Selalu kembali ke aplikasi di localhost:3000 setelah sesi siap, baik dari cache maupun login baru.
    // Tanpa ini, halaman terakhir bisa masih di origin SSO dan perintah berikutnya gagal.
    cy.visit('/')
    cy.location('host').should('eq', 'localhost:3000')
  })
})

export {}
