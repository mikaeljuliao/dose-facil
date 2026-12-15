import express from 'express';
import cors from 'cors';
import {
  createItem,
  deleteItem,
  getStore,
  replaceCollection,
  replaceDoses,
  updateItem,
} from './store.js';

const app = express();
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

function collectionRoutes(name, route) {
  app.get(`/api/${route}`, async (_request, response) => {
    const store = await getStore();
    response.json(store[name]);
  });

  app.post(`/api/${route}`, async (request, response) => {
    if (!request.body?.id) {
      request.body.id = `${route}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    const item = await createItem(name, request.body);
    response.status(201).json(item);
  });

  app.put(`/api/${route}/:id`, async (request, response) => {
    const item = await updateItem(name, request.params.id, request.body);
    if (!item) return response.status(404).json({ message: 'Registro não encontrado.' });
    return response.json(item);
  });

  app.delete(`/api/${route}/:id`, async (request, response) => {
    const deleted = await deleteItem(name, request.params.id);
    if (!deleted) return response.status(404).json({ message: 'Registro não encontrado.' });
    return response.status(204).send();
  });
}

collectionRoutes('medications', 'medications');
collectionRoutes('treatments', 'treatments');
collectionRoutes('history', 'history');
collectionRoutes('healthMeasurements', 'health-measures');
collectionRoutes('emergencyContacts', 'emergency-contacts');

app.get('/api/doses/:date', async (request, response) => {
  const store = await getStore();
  response.json(store.doses[request.params.date] || []);
});

app.put('/api/doses/:date', async (request, response) => {
  if (!Array.isArray(request.body)) {
    return response.status(400).json({ message: 'Informe uma lista de doses.' });
  }
  const doses = await replaceDoses(request.params.date, request.body);
  return response.json(doses);
});

app.put('/api/state', async (request, response) => {
  const collections = [
    'medications',
    'treatments',
    'history',
    'healthMeasurements',
    'emergencyContacts',
  ];

  for (const name of collections) {
    if (Object.prototype.hasOwnProperty.call(request.body || {}, name)) {
      await replaceCollection(name, request.body[name]);
    }
  }

  if (request.body?.doses && typeof request.body.doses === 'object') {
    for (const [date, doses] of Object.entries(request.body.doses)) {
      await replaceDoses(date, doses);
    }
  }

  return response.json(await getStore());
});

const port = Number(process.env.API_PORT || 4000);
app.listen(port, '0.0.0.0', () => {
  console.log(`DoseFácil API ouvindo em http://localhost:${port}`);
});
