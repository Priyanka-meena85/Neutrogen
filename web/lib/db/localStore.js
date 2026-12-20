import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DATA_DIR, ensureDirSafe } from '../config/paths.js';

const DB_FILE = path.join(DATA_DIR, 'nutragen_db.json');

const EMPTY_DB = {
  products: [],
  blogs: [],
  blogCategories: [],
  enquiries: [],
  quotes: [],
  sampleOrders: [],
  orders: [],
  customBlends: [],
  plantTours: [],
  buyerUsers: [],
  adminUsers: [],
  seoSettings: [],
  auditLogs: [],
  batchRecords: [],
  crmItems: [],
  messages: [],
};

let cache = null;

function ensureStore() {
  if (!cache) {
    try {
      ensureDirSafe(DATA_DIR);
      if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
      }
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cache = { ...EMPTY_DB, ...JSON.parse(raw) };
    } catch (err) {
      // Falling back to an empty store here would silently masquerade as "no data yet"
      // instead of a load failure, so this is logged loudly rather than swallowed.
      console.error(`[LocalStore] Failed to load ${DB_FILE}: ${err?.message || err}. Starting from an empty store.`);
      cache = structuredClone(EMPTY_DB);
    }
  }
  return cache;
}

// Throws on failure instead of swallowing it — callers must not report a write as
// successful when it was never actually durable (the in-memory `cache` already has the
// change either way, so a caller that chooses to ignore this is an explicit decision,
// not a silent one).
function persist() {
  if (!cache) return;
  ensureDirSafe(DATA_DIR);
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cache, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function matchesFilter(doc, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val === undefined) return true;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if ('$ne' in val) return doc[key] !== val.$ne;
      if ('$lte' in val) return new Date(doc[key]) <= new Date(val.$lte);
      if ('$in' in val) return val.$in.includes(doc[key]);
    }
    return doc[key] === val;
  });
}

export function createLocalCollection(collectionName) {
  return {
    async find(filter = {}, { sort } = {}) {
      const db = ensureStore();
      let items = (db[collectionName] || []).filter((doc) => matchesFilter(doc, filter));
      if (sort) {
        const [[field, dir]] = Object.entries(sort);
        items = [...items].sort((a, b) => {
          const av = a[field] ?? '';
          const bv = b[field] ?? '';
          if (av < bv) return dir === -1 ? 1 : -1;
          if (av > bv) return dir === -1 ? -1 : 1;
          return 0;
        });
      }
      return items.map((x) => structuredClone(x));
    },

    async findOne(filter = {}) {
      const db = ensureStore();
      const found = (db[collectionName] || []).find((doc) => matchesFilter(doc, filter));
      return found ? structuredClone(found) : null;
    },

    async findById(id) {
      const db = ensureStore();
      const found = (db[collectionName] || []).find((doc) => doc._id === id);
      return found ? structuredClone(found) : null;
    },

    async create(payload) {
      const db = ensureStore();
      const now = new Date().toISOString();
      const doc = {
        _id: crypto.randomUUID(),
        ...structuredClone(payload),
        createdAt: payload.createdAt || now,
        updatedAt: now,
      };
      db[collectionName].push(doc);
      persist();
      return structuredClone(doc);
    },

    async updateById(id, updates) {
      const db = ensureStore();
      const list = db[collectionName] || [];
      const idx = list.findIndex((doc) => doc._id === id);
      if (idx === -1) return null;
      const updated = {
        ...list[idx],
        ...structuredClone(updates),
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updated;
      persist();
      return structuredClone(updated);
    },

    async deleteById(id) {
      const db = ensureStore();
      const list = db[collectionName] || [];
      const idx = list.findIndex((doc) => doc._id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      persist();
      return structuredClone(removed);
    },

    async count(filter = {}) {
      const db = ensureStore();
      return (db[collectionName] || []).filter((doc) => matchesFilter(doc, filter)).length;
    },

    async incrementField(id, field, amount = 1) {
      const db = ensureStore();
      const list = db[collectionName] || [];
      const idx = list.findIndex((doc) => doc._id === id);
      if (idx === -1) return null;
      list[idx][field] = Number(list[idx][field] || 0) + amount;
      list[idx].updatedAt = new Date().toISOString();
      persist();
      return structuredClone(list[idx]);
    },
  };
}
