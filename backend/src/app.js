import express from 'express';
import cors from 'cors';
import { prisma as defaultPrisma } from './db.js';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  parseCookies,
  SESSION_COOKIE,
  sessionCookie,
  verifyPassword,
  verifySessionToken,
} from './auth.js';

function withoutId(body) {
  const result = { ...(body || {}) };
  delete result.id;
  return result;
}

export function createApp(prisma = defaultPrisma) {
  const app = express();
  app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));

  async function getSessionOwner(request) {
    const token = parseCookies(request)[SESSION_COOKIE];
    if (!token) return null;
    const userId = await verifySessionToken(token);
    if (!userId) return null;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    return user?.id || null;
  }

  async function requireSessionOwner(request, response) {
    const ownerId = await getSessionOwner(request);
    if (!ownerId) {
      response.status(401).json({ message: 'Autenticação necessária.' });
      return null;
    }
    return ownerId;
  }

  app.get('/api/health', async (_request, response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      response.json({ status: 'ok', database: 'connected' });
    } catch {
      response.status(503).json({ status: 'degraded', database: 'disconnected' });
    }
  });

  app.post('/api/auth/register', async (request, response) => {
    const name = String(request.body?.name || '').trim();
    const email = String(request.body?.email || '').trim().toLowerCase();
    const password = String(request.body?.password || '');

    if (name.length < 2 || name.length > 100) {
      return response.status(400).json({ message: 'Informe seu nome.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
      return response.status(400).json({ message: 'Informe um e-mail válido.' });
    }
    if (password.length < 8 || password.length > 1024) {
      return response.status(400).json({ message: 'Use uma senha com pelo menos 8 caracteres.' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return response.status(409).json({ message: 'Já existe uma conta com este e-mail.' });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
      },
    });

    const token = await createSessionToken(user.id);
    response.setHeader('Set-Cookie', sessionCookie(token));
    return response.status(201).json({ authenticated: true, user: { id: user.id, name: user.name, email: user.email } });
  });

  app.post('/api/auth/login', async (request, response) => {
    const email = String(request.body?.email || '').trim().toLowerCase();
    const password = String(request.body?.password || '');
    if (!email || !password) {
      return response.status(400).json({ message: 'Informe seu e-mail e senha.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return response.status(401).json({ message: 'E-mail ou senha não conferem.' });
    }

    const token = await createSessionToken(user.id);
    response.setHeader('Set-Cookie', sessionCookie(token));
    return response.json({ authenticated: true, user: { id: user.id, name: user.name, email: user.email } });
  });

  app.get('/api/auth/session', async (request, response) => {
    const ownerId = await getSessionOwner(request);
    if (!ownerId) return response.json({ authenticated: false });
    const user = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, name: true, email: true },
    });
    return response.json(user
      ? { authenticated: true, user }
      : { authenticated: false });
  });

  app.post('/api/auth/logout', (_request, response) => {
    response.setHeader('Set-Cookie', clearSessionCookie());
    return response.json({ authenticated: false });
  });

  function collectionRoutes(config) {
    const { route, model, nameField = 'name' } = config;

    app.get(`/api/${route}`, async (request, response) => {
      const ownerId = await requireSessionOwner(request, response);
      if (!ownerId) return;
      const records = await model.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'desc' },
      });
      response.json(records.map((record) => ({
        id: record.id,
        ...(record.details || {}),
      })));
    });

    app.post(`/api/${route}`, async (request, response) => {
      const ownerId = await requireSessionOwner(request, response);
      if (!ownerId) return;
      const id = request.body?.id || `${route}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const details = withoutId(request.body);
      const record = await model.create({
        data: {
          id,
          ownerId,
          [nameField]: String(details.nome || details.name || ''),
          details,
          ...(route === 'emergency-contacts'
            ? {
                phone: String(details.telefone || details.phone || ''),
                category: String(details.tipo || details.category || 'outro'),
              }
            : {}),
        },
      });
      response.status(201).json({ id: record.id, ...(record.details || {}) });
    });

    app.put(`/api/${route}/:id`, async (request, response) => {
      const ownerId = await requireSessionOwner(request, response);
      if (!ownerId) return;
      const existing = await model.findFirst({
        where: { id: request.params.id, ownerId },
      });
      if (!existing) return response.status(404).json({ message: 'Registro não encontrado.' });
      const details = withoutId(request.body);
      const record = await model.update({
        where: { id: request.params.id },
        data: {
          ...(nameField
            ? { [nameField]: String(details.nome || details.name || existing[nameField] || '') }
            : {}),
          details: { ...(existing.details || {}), ...details },
          ...(route === 'emergency-contacts'
            ? {
                phone: String(details.telefone || details.phone || existing.phone || ''),
                category: String(details.tipo || details.category || existing.category || 'outro'),
              }
            : {}),
        },
      });
      return response.json({ id: record.id, ...(record.details || {}) });
    });

    app.delete(`/api/${route}/:id`, async (request, response) => {
      const ownerId = await requireSessionOwner(request, response);
      if (!ownerId) return;
      const result = await model.deleteMany({
        where: { id: request.params.id, ownerId },
      });
      if (result.count === 0) return response.status(404).json({ message: 'Registro não encontrado.' });
      return response.status(204).send();
    });
  }

  collectionRoutes({ route: 'medications', model: prisma.medication, nameField: 'name' });
  collectionRoutes({ route: 'treatments', model: prisma.treatment, nameField: 'name' });
  collectionRoutes({ route: 'history', model: prisma.historyEntry, nameField: null });
  collectionRoutes({ route: 'emergency-contacts', model: prisma.emergencyContact, nameField: 'name' });

  app.get('/api/health-measures', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const records = await prisma.healthMeasurement.findMany({
      where: { ownerId },
      orderBy: { measuredAt: 'desc' },
    });
    response.json(records.map((record) => ({ id: record.id, ...(record.details || {}) })));
  });

  app.post('/api/health-measures', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const details = withoutId(request.body);
    const id = request.body?.id || `health-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const record = await prisma.healthMeasurement.create({
      data: {
        id,
        metricId: String(details.metricId || details.metric || ''),
        measuredAt: new Date(details.timestamp || details.measuredAt || Date.now()),
        details,
        ownerId,
      },
    });
    response.status(201).json({ id: record.id, ...(record.details || {}) });
  });

  app.put('/api/health-measures/:id', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const existing = await prisma.healthMeasurement.findFirst({
      where: { id: request.params.id, ownerId },
    });
    if (!existing) return response.status(404).json({ message: 'Registro não encontrado.' });
    const details = { ...(existing.details || {}), ...withoutId(request.body) };
    const record = await prisma.healthMeasurement.update({
      where: { id: request.params.id },
      data: {
        metricId: String(details.metricId || details.metric || existing.metricId),
        measuredAt: new Date(details.timestamp || details.measuredAt || existing.measuredAt),
        details,
      },
    });
    return response.json({ id: record.id, ...(record.details || {}) });
  });

  app.delete('/api/health-measures/:id', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const result = await prisma.healthMeasurement.deleteMany({
      where: { id: request.params.id, ownerId },
    });
    if (result.count === 0) return response.status(404).json({ message: 'Registro não encontrado.' });
    return response.status(204).send();
  });

  app.get('/api/doses/:date', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const doses = await prisma.dose.findMany({
      where: { localDate: request.params.date, ownerId },
      orderBy: { createdAt: 'asc' },
    });
    response.json(doses.map((dose) => ({ id: dose.id, status: dose.status, ...(dose.details || {}) })));
  });

  app.put('/api/doses/:date', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    if (!Array.isArray(request.body)) {
      return response.status(400).json({ message: 'Informe uma lista de doses.' });
    }
    await prisma.dose.deleteMany({ where: { localDate: request.params.date, ownerId } });
    await prisma.dose.createMany({
      data: request.body.map((dose) => ({
        id: String(dose.id),
        localDate: request.params.date,
        status: String(dose.status || 'pending'),
        details: withoutId(dose),
        ownerId,
      })),
    });
    return response.json(request.body);
  });

  app.put('/api/state', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const state = request.body || {};

    await prisma.$transaction(async (tx) => {
      if (Array.isArray(state.medications)) {
        await tx.medication.deleteMany({ where: { ownerId } });
        await tx.medication.createMany({
          data: state.medications.map((item) => ({
            id: String(item.id),
            name: String(item.nome || item.name || ''),
            details: withoutId(item),
            ownerId,
          })),
        });
      }

      if (Array.isArray(state.treatments)) {
        await tx.treatment.deleteMany({ where: { ownerId } });
        await tx.treatment.createMany({
          data: state.treatments.map((item) => ({
            id: String(item.id),
            name: String(item.nome || item.name || ''),
            details: withoutId(item),
            ownerId,
          })),
        });
      }

      if (Array.isArray(state.history)) {
        await tx.historyEntry.deleteMany({ where: { ownerId } });
        await tx.historyEntry.createMany({
          data: state.history.map((item) => ({
            id: String(item.id),
            details: withoutId(item),
            ownerId,
          })),
        });
      }

      if (Array.isArray(state.healthMeasurements)) {
        await tx.healthMeasurement.deleteMany({ where: { ownerId } });
        await tx.healthMeasurement.createMany({
          data: state.healthMeasurements.map((item) => ({
            id: String(item.id),
            metricId: String(item.metricId || item.metric || ''),
            measuredAt: new Date(item.timestamp || item.measuredAt || Date.now()),
            details: withoutId(item),
            ownerId,
          })),
        });
      }

      if (Array.isArray(state.emergencyContacts)) {
        await tx.emergencyContact.deleteMany({ where: { ownerId } });
        await tx.emergencyContact.createMany({
          data: state.emergencyContacts.map((item) => ({
            id: String(item.id),
            name: String(item.nome || item.name || ''),
            phone: String(item.telefone || item.phone || ''),
            category: String(item.tipo || item.category || 'outro'),
            details: withoutId(item),
            ownerId,
          })),
        });
      }

      if (state.doses && typeof state.doses === 'object') {
        await tx.dose.deleteMany({ where: { ownerId } });
        const doseRows = [];
        for (const [date, doses] of Object.entries(state.doses)) {
          if (!Array.isArray(doses)) continue;
          for (const dose of doses) {
            doseRows.push({
              id: String(dose.id),
              localDate: date,
              status: String(dose.status || 'pending'),
              details: withoutId(dose),
              ownerId,
            });
          }
        }
        if (doseRows.length > 0) await tx.dose.createMany({ data: doseRows });
      }
    });

    return response.json({ status: 'saved' });
  });

  app.get('/api/state', async (request, response) => {
    const ownerId = await requireSessionOwner(request, response);
    if (!ownerId) return;
    const ownerFilter = { ownerId };
    const [medications, treatments, history, healthMeasurements, emergencyContacts, doses] =
      await Promise.all([
        prisma.medication.findMany({ where: ownerFilter, orderBy: { createdAt: 'desc' } }),
        prisma.treatment.findMany({ where: ownerFilter, orderBy: { createdAt: 'desc' } }),
        prisma.historyEntry.findMany({ where: ownerFilter, orderBy: { createdAt: 'desc' } }),
        prisma.healthMeasurement.findMany({ where: ownerFilter, orderBy: { measuredAt: 'desc' } }),
        prisma.emergencyContact.findMany({ where: ownerFilter, orderBy: { createdAt: 'desc' } }),
        prisma.dose.findMany({ where: ownerFilter, orderBy: [{ localDate: 'asc' }, { createdAt: 'asc' }] }),
      ]);

    const dosesByDate = {};
    doses.forEach((dose) => {
      if (!dosesByDate[dose.localDate]) dosesByDate[dose.localDate] = [];
      dosesByDate[dose.localDate].push({
        id: dose.id,
        status: dose.status,
        ...(dose.details || {}),
      });
    });

    return response.json({
      medications: medications.map((record) => ({ id: record.id, ...(record.details || {}) })),
      treatments: treatments.map((record) => ({ id: record.id, ...(record.details || {}) })),
      history: history.map((record) => ({ id: record.id, ...(record.details || {}) })),
      healthMeasurements: healthMeasurements.map((record) => ({
        id: record.id,
        ...(record.details || {}),
      })),
      emergencyContacts: emergencyContacts.map((record) => ({
        id: record.id,
        ...(record.details || {}),
      })),
      doses: dosesByDate,
    });
  });

  return app;
}
