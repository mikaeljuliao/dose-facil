/* global cy, describe, it, beforeEach */
describe('DoseFácil — Fluxos principais E2E (Cypress)', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/auth/session', {
      statusCode: 200,
      body: { authenticated: false },
    }).as('getSession');

    cy.clearLocalStorage();
    cy.visit('/');
    cy.wait('@getSession');
  });

  it('permite escolher continuar sem conta e navegar pelo modal de login/cadastro', () => {
    cy.contains('Quer guardar seus dados em uma conta?').should('be.visible');
    cy.contains('button', 'Continuar sem conta').click();
    cy.contains('Quer guardar seus dados em uma conta?').should('not.exist');

    cy.contains('button', 'Entrar ou criar conta').click();
    cy.get('[role="dialog"]').within(() => {
      cy.contains('Entrar no DoseFácil').should('be.visible');
      cy.contains('button', 'Criar conta').click();
      cy.contains('Criar minha conta').should('be.visible');
      cy.contains('button', 'Continuar sem conta').click();
    });
  });

  it('cadastra um medicamento, exibe no telão e marca dose como tomada', () => {
    cy.contains('button', 'Continuar sem conta').click();
    cy.contains('button', 'Cadastrar remédio').first().click();

    // Etapa 1: Nome
    cy.get('#nome-remedio').type('Dipirona 500mg');
    cy.contains('button', 'Continuar').click();

    // Etapa 2: Forma e dose
    cy.contains('button', 'Comprimido').click();
    cy.get('#quantidade-dose').type('1');
    cy.contains('button', 'Continuar').click();

    // Etapa 3: Horário fixo
    cy.contains('button', 'Horários fixos').click();
    cy.get('input[type="time"]').first().type('23:55');
    cy.contains('button', 'Continuar').click();

    // Etapa 4: Confirmação
    cy.contains('Dipirona 500mg').should('be.visible');
    cy.get('[role="dialog"]').contains('button', 'Cadastrar remédio').click();

    // Verifica na aba Remédios e volta ao Início
    cy.contains('Dipirona 500mg').should('be.visible');
    cy.contains('button', 'Início').first().click();

    // Verifica no telão e marca como tomada
    cy.contains('Dipirona 500mg').should('be.visible');
    cy.contains('button', 'JÁ TOMEI').click();
    cy.contains('Dose registrada!').should('be.visible');
  });

  it('navega pelas telas de Saúde, Como usar e Emergência', () => {
    cy.contains('button', 'Continuar sem conta').click();

    cy.contains('button', 'Saúde').first().click();
    cy.contains('Orientações').should('be.visible');

    cy.contains('button', 'Como usar').first().click();
    cy.contains('Como usar o DoseFácil').should('be.visible');

    cy.contains('button', 'Emergência').first().click();
    cy.contains('192').should('be.visible');
  });
});
