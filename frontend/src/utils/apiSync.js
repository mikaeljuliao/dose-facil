let authenticatedSession = false;

export function setApiAuthenticated(value) {
  authenticatedSession = Boolean(value);
}

export function isApiAuthenticated() {
  return authenticatedSession;
}

export async function fetchApiState() {
  const response = await fetch('/api/state', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Erro ao carregar dados da API: ${response.status}`);
  return response.json();
}

export function getLocalApiState() {
  const read = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  };

  return {
    medications: read('dosefacil_medications', []),
    treatments: read('dosefacil_treatments', []),
    history: read('dosefacil_history', []),
    healthMeasurements: read('dosefacil_health_diary', []),
    emergencyContacts: read('dosefacil_emergency_contacts', []),
    doses: read('dosefacil_doses', {}),
  };
}

export async function saveApiState(state) {
  const response = await fetch('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  });
  if (!response.ok) throw new Error(`Erro ao salvar dados na API: ${response.status}`);
  return response.json();
}

export async function fetchAccountSession() {
  const response = await fetch('/api/auth/session', { cache: 'no-store' });
  if (!response.ok) throw new Error('Não foi possível consultar a conta.');
  return response.json();
}

export async function registerAccount({ name, email, password }) {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Não foi possível criar a conta.');
  return result;
}

export async function loginAccount({ email, password }) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Não foi possível entrar.');
  return result;
}

export async function logoutAccount() {
  const response = await fetch('/api/auth/logout', { method: 'POST' });
  if (!response.ok) throw new Error('Não foi possível sair.');
  return response.json();
}
