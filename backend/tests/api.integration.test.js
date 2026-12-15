import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';

function createInMemoryPrisma() {
  const users = new Map();
  const collections = {
    medication: [],
    treatment: [],
    historyEntry: [],
    healthMeasurement: [],
    emergencyContact: [],
    dose: [],
  };

  const makeModel = (key) => ({
    findMany: jest.fn(async ({ where } = {}) =>
      collections[key].filter((item) => (!where?.ownerId ? true : item.ownerId === where.ownerId))
    ),
    findFirst: jest.fn(async ({ where } = {}) =>
      collections[key].find(
        (item) => item.id === where?.id && (!where?.ownerId || item.ownerId === where.ownerId)
      ) || null
    ),
    create: jest.fn(async ({ data }) => {
      collections[key].push(data);
      return data;
    }),
    createMany: jest.fn(async ({ data }) => {
      collections[key].push(...data);
      return { count: data.length };
    }),
    deleteMany: jest.fn(async ({ where } = {}) => {
      const before = collections[key].length;
      collections[key] = collections[key].filter(
        (item) => item.ownerId !== where?.ownerId
      );
      return { count: before - collections[key].length };
    }),
  });

  const prisma = {
    $queryRaw: jest.fn(async () => [{ '?column?': 1 }]),
    user: {
      findUnique: jest.fn(async ({ where }) => {
        if (where.email) {
          return [...users.values()].find((user) => user.email === where.email) || null;
        }
        return users.get(where.id) || null;
      }),
      create: jest.fn(async ({ data }) => {
        const user = { id: `user-${users.size + 1}`, ...data };
        users.set(user.id, user);
        return user;
      }),
    },
    medication: makeModel('medication'),
    treatment: makeModel('treatment'),
    historyEntry: makeModel('historyEntry'),
    healthMeasurement: makeModel('healthMeasurement'),
    emergencyContact: makeModel('emergencyContact'),
    dose: makeModel('dose'),
    $transaction: jest.fn(async (callback) => callback(prisma)),
  };

  return prisma;
}

describe('Backend API integration tests (Supertest + Jest)', () => {
  let app;
  let mockPrisma;

  beforeAll(() => {
    process.env.DOSEFACIL_JWT_SECRET = 'chave-secreta-de-teste-com-mais-de-32-bytes';
  });

  beforeEach(() => {
    mockPrisma = createInMemoryPrisma();
    app = createApp(mockPrisma);
  });

  it('GET /api/health returns connected status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('blocks unauthenticated access to /api/state with 401', async () => {
    const response = await request(app).get('/api/state');

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Autenticação necessária/i);
  });

  it('registers, checks session, saves state, logs out, and logs back in', async () => {
    const agent = request.agent(app);

    const registerResponse = await agent.post('/api/auth/register').send({
      name: 'Maria Teste',
      email: 'maria@example.com',
      password: 'SenhaForte123',
    });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.authenticated).toBe(true);
    expect(registerResponse.body.user.email).toBe('maria@example.com');

    const sessionResponse = await agent.get('/api/auth/session');
    expect(sessionResponse.status).toBe(200);
    expect(sessionResponse.body.authenticated).toBe(true);

    const saveResponse = await agent.put('/api/state').send({
      medications: [{ id: 'med-1', nome: 'Dipirona 500mg' }],
      treatments: [],
      history: [],
      healthMeasurements: [],
      emergencyContacts: [],
      doses: {},
    });
    expect(saveResponse.status).toBe(200);

    const stateResponse = await agent.get('/api/state');
    expect(stateResponse.status).toBe(200);
    expect(stateResponse.body.medications).toHaveLength(1);
    expect(stateResponse.body.medications[0].nome).toBe('Dipirona 500mg');

    const logoutResponse = await agent.post('/api/auth/logout');
    expect(logoutResponse.status).toBe(200);
    expect(logoutResponse.body.authenticated).toBe(false);

    const blockedAfterLogout = await agent.get('/api/state');
    expect(blockedAfterLogout.status).toBe(401);

    const wrongLogin = await agent.post('/api/auth/login').send({
      email: 'maria@example.com',
      password: 'SenhaErrada',
    });
    expect(wrongLogin.status).toBe(401);

    const validLogin = await agent.post('/api/auth/login').send({
      email: 'maria@example.com',
      password: 'SenhaForte123',
    });
    expect(validLogin.status).toBe(200);
    expect(validLogin.body.authenticated).toBe(true);
  });
});
