import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { isMongoConnected } from '../config/db.js';
import { Models } from '../models/schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'nexus-db.json');

const COLLECTIONS = [
  'User', 'Workspace', 'Note', 'Project', 'Bookmark', 'Task', 'Connection', 'Dashboard', 'Activity'
];

let memDb = null;

function loadLocalDb() {
  if (memDb) return memDb;
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memDb = JSON.parse(raw);
      for (const col of COLLECTIONS) {
        if (!Array.isArray(memDb[col])) memDb[col] = [];
      }
      return memDb;
    } catch {
      // Fallback to fresh structure if file is corrupted
    }
  }
  memDb = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  saveLocalDb();
  return memDb;
}

function saveLocalDb() {
  if (!memDb) return;
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(memDb, null, 2), 'utf-8');
}

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function matchesFilter(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (v === undefined) continue;
    if (k === '$or' && Array.isArray(v)) {
      if (!v.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (doc[k] !== v) {
      // Handle array membership or string comparison
      if (Array.isArray(doc[k]) && doc[k].includes(v)) continue;
      return false;
    }
  }
  return true;
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (plain._id) plain._id = String(plain._id);
  return plain;
}

export const store = {
  async find(collection, filter = {}, options = {}) {
    if (isMongoConnected()) {
      let query = Models[collection].find(filter);
      if (options.sort) query = query.sort(options.sort);
      if (options.limit) query = query.limit(options.limit);
      const docs = await query.exec();
      return docs.map(normalizeDoc);
    }

    const db = loadLocalDb();
    let results = db[collection].filter((d) => matchesFilter(d, filter));
    if (options.sort) {
      const [[field, dir]] = Object.entries(options.sort);
      results = [...results].sort((a, b) => {
        const av = a[field] ?? '';
        const bv = b[field] ?? '';
        if (av < bv) return dir === -1 ? 1 : -1;
        if (av > bv) return dir === -1 ? -1 : 1;
        return 0;
      });
    }
    if (options.limit) results = results.slice(0, options.limit);
    return results.map((d) => ({ ...d }));
  },

  async findOne(collection, filter = {}) {
    if (isMongoConnected()) {
      const doc = await Models[collection].findOne(filter).exec();
      return normalizeDoc(doc);
    }
    const db = loadLocalDb();
    const found = db[collection].find((d) => matchesFilter(d, filter));
    return found ? { ...found } : null;
  },

  async findById(collection, id) {
    if (!id) return null;
    if (isMongoConnected()) {
      try {
        const doc = await Models[collection].findById(id).exec();
        return normalizeDoc(doc);
      } catch {
        return null;
      }
    }
    const db = loadLocalDb();
    const found = db[collection].find((d) => d._id === String(id));
    return found ? { ...found } : null;
  },

  async create(collection, data) {
    if (isMongoConnected()) {
      const doc = await Models[collection].create(data);
      return normalizeDoc(doc);
    }
    const db = loadLocalDb();
    const now = new Date().toISOString();
    const record = {
      _id: genId(),
      ...data,
      createdAt: data.createdAt || now,
      updatedAt: data.updatedAt || now,
    };
    db[collection].push(record);
    saveLocalDb();
    return { ...record };
  },

  async updateById(collection, id, updates) {
    if (isMongoConnected()) {
      const doc = await Models[collection].findByIdAndUpdate(id, updates, { new: true }).exec();
      return normalizeDoc(doc);
    }
    const db = loadLocalDb();
    const idx = db[collection].findIndex((d) => d._id === String(id));
    if (idx === -1) return null;
    db[collection][idx] = {
      ...db[collection][idx],
      ...updates,
      _id: db[collection][idx]._id,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return { ...db[collection][idx] };
  },

  async deleteById(collection, id) {
    if (isMongoConnected()) {
      const doc = await Models[collection].findByIdAndDelete(id).exec();
      return normalizeDoc(doc);
    }
    const db = loadLocalDb();
    const idx = db[collection].findIndex((d) => d._id === String(id));
    if (idx === -1) return null;
    const [removed] = db[collection].splice(idx, 1);
    saveLocalDb();
    return removed;
  },

  async deleteMany(collection, filter = {}) {
    if (isMongoConnected()) {
      return await Models[collection].deleteMany(filter).exec();
    }
    const db = loadLocalDb();
    const before = db[collection].length;
    db[collection] = db[collection].filter((d) => !matchesFilter(d, filter));
    saveLocalDb();
    return { deletedCount: before - db[collection].length };
  },
};
