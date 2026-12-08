// TC-S01: Login -> Dashboard Arsip -> Logout (regresi, transisi state).
describe('TC-S01 Login, dashboard arsip, lalu logout', () => {
  it('menu Arsip muncul setelah login, dan /arsip diblokir setelah logout', () => {
    cy.loginSSO('staffKaprodi')

    cy.visit('/')
    cy.contains('nav a, aside a', /Daftar Arsip|Dashboard/).should('be.visible')

    cy.visit('/arsip')
    cy.url().should('include', '/arsip')
    cy.get('h1').should('be.visible')

    // Logout lewat menu akun di Topbar (aria-label "Menu akun <nama>"), lalu "Keluar Sistem".
    cy.get('button[aria-label^="Menu akun"]').click()
    cy.contains('a', 'Keluar Sistem').click()

    cy.visit('/arsip')
    cy.url().should('include', '/login')
  })
})
