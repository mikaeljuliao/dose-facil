let authenticatedSession = false;

export function setApiAuthenticated(value) {
  authenticatedSession = Boolean(value);
}

export function isApiAuthenticated() {
  return authenticatedSession;
}

const SERVICE_UNAVAILABLE_MESSAGE =
  'Serviço temporariamente indisponível. Você pode continuar usando o aplicativo sem conta e tentar novamente mais tarde.';
const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

async function requestJson(url, options = {}, fallbackMessage = 'Ocorreu um erro inesperado. Tente novamente.') {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }

  const rawText = await response.text();
  let data = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (data?.message) {
      throw new Error(data.message);
    }
    if (response.status >= 500 || response.status === 404 || !data) {
      throw new Error(SERVICE_UNAVAILABLE_MESSAGE);
    }
    throw new Error(fallbackMessage);
  }

  if (!data) {
    throw new Error(SERVICE_UNAVAILABLE_MESSAGE);
  }

  return data;
}

export async function fetchApiState() {
  return requestJson('/api/state', { cache: 'no-store' }, 'Não foi possível carregar seus dados salvos.');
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
  return requestJson(
    '/api/state',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    },
    'Não foi possível salvar seus dados na conta.'
  );
}

export async function fetchAccountSession() {
  return requestJson('/api/auth/session', { cache: 'no-store' }, 'Não foi possível consultar a conta.');
}

export async function registerAccount({ name, email, password }) {
  return requestJson(
    '/api/auth/register',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    },
    'Não foi possível criar a conta.'
  );
}

export async function loginAccount({ email, password }) {
  return requestJson(
    '/api/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    },
    'Não foi possível entrar na conta.'
  );
}

export async function logoutAccount() {
  return requestJson('/api/auth/logout', { method: 'POST' }, 'Não foi possível sair da conta.');
}
