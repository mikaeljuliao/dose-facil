import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dataPath = resolve(dirname(fileURLToPath(import.meta.url)), '../data/store.json');

const emptyStore = {
  medications: [],
  treatments: [],
  doses: {},
  history: [],
  healthMeasurements: [],
  emergencyContacts: [],
};

let store = structuredClone(emptyStore);
let ready;

async function loadStore() {
  try {
    const raw = await readFile(dataPath, 'utf8');
    store = { ...structuredClone(emptyStore), ...JSON.parse(raw) };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

ready = loadStore();

async function saveStore() {
  await ready;
  await mkdir(dirname(dataPath), { recursive: true });
  const temporaryPath = `${dataPath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(store, null, 2), 'utf8');
  await rename(temporaryPath, dataPath);
}

export async function getStore() {
  await ready;
  return structuredClone(store);
}

export async function replaceCollection(name, value) {
  await ready;
  store[name] = value;
  await saveStore();
  return structuredClone(store[name]);
}

export async function replaceDoses(date, doses) {
  await ready;
  store.doses[date] = doses;
  await saveStore();
  return structuredClone(doses);
}

export async function getItem(name, id) {
  await ready;
  return store[name].find((item) => String(item.id) === String(id)) || null;
}

export async function createItem(name, item) {
  await ready;
  store[name].unshift(item);
  await saveStore();
  return structuredClone(item);
}

export async function updateItem(name, id, changes) {
  await ready;
  const index = store[name].findIndex((item) => String(item.id) === String(id));
  if (index === -1) return null;
  store[name][index] = { ...store[name][index], ...changes, id: store[name][index].id };
  await saveStore();
  return structuredClone(store[name][index]);
}

export async function deleteItem(name, id) {
  await ready;
  const before = store[name].length;
  store[name] = store[name].filter((item) => String(item.id) !== String(id));
  if (store[name].length === before) return false;
  await saveStore();
  return true;
}
