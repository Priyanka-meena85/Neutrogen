import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Models } from '../models/schemas.js';
import { createLocalCollection } from './localStore.js';

// null = not yet determined. Starting here instead of optimistically at env.dbMode matters:
// Next.js statically prerenders any route/page that doesn't opt out of it, in an isolated
// build-time worker that never runs instrumentation.js (where connectDatabase() is normally
// awaited once at server boot). Without this guard, a build-time db.* call would see
// env.dbMode === 'mongodb' and send a query before mongoose ever connected, which Mongoose
// just buffers until it times out 10s later and fails the whole build.
let activeMode = null;
let dbDegradedReason = '';
let connectPromise = null;

/** Safe, credential-free description of why the database is degraded ('' when healthy). */
export function getDbDegradedReason() {
  return dbDegradedReason;
}

export async function connectDatabase() {
  if (connectPromise) return connectPromise;
  connectPromise = (async () => {
    if (env.dbMode === 'mongodb' && env.mongoUri) {
      try {
        await mongoose.connect(env.mongoUri, {
          serverSelectionTimeoutMS: 12000,
          maxPoolSize: 5,
        });
        activeMode = 'mongodb';
        dbDegradedReason = '';
        console.log('[DB] Connected to MongoDB');
        return activeMode;
      } catch (err) {
        // Never hard-crash a serverless deployment because MongoDB is unreachable
        // (typically an Atlas IP allow-list or wrong credentials). Serve the catalogue
        // from the ephemeral store and surface the problem through /api/health.
        if (env.isProd && !env.isServerless) {
          throw err;
        }
        dbDegradedReason = String(err?.message || 'MongoDB connection failed')
          .replace(/mongodb(\+srv)?:\/\/\S+/gi, 'mongodb://[redacted]')
          .slice(0, 160);
        console.error(`[DB] MongoDB unreachable (${dbDegradedReason}). Falling back to the local ephemeral store.`);
        activeMode = 'local';
        // Don't cache a failed attempt: a later request on this same warm instance
        // (or the build-time worker) should retry rather than stay stuck in degraded
        // mode for the instance's whole lifetime over what may be a transient hiccup.
        connectPromise = null;
        return activeMode;
      }
    }
    activeMode = 'local';
    console.log('[DB] Using local persistent data store (web/data/nutragen_db.json)');
    return activeMode;
  })();
  return connectPromise;
}

/** Ensures connectDatabase() has run at least once before a db.* call proceeds — the
 * safety net for code paths (build-time static generation) that bypass instrumentation.js.
 * Also retries a prior failed attempt (see the catch branch above) instead of staying
 * degraded for an instance's whole lifetime. */
async function ensureConnected() {
  if (activeMode === null || (activeMode === 'local' && dbDegradedReason)) {
    await connectDatabase();
  }
}

export function getActiveDbMode() {
  return activeMode ?? env.dbMode;
}

function wrapModel(mongooseModel, localName) {
  const local = createLocalCollection(localName);

  return {
    async find(filter = {}, { sort } = {}) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        let query = mongooseModel.find(filter);
        if (sort) query = query.sort(sort);
        return query.lean();
      }
      return local.find(filter, { sort });
    },

    async findOne(filter = {}) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        return mongooseModel.findOne(filter).lean();
      }
      return local.findOne(filter);
    },

    async findById(id) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findById(id).lean();
      }
      return local.findById(id);
    },

    async create(payload) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        const created = await mongooseModel.create(payload);
        return created.toObject();
      }
      return local.create(payload);
    },

    async updateById(id, updates) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      }
      return local.updateById(id, updates);
    },

    async deleteById(id) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findByIdAndDelete(id).lean();
      }
      return local.deleteById(id);
    },

    async count(filter = {}) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        return mongooseModel.countDocuments(filter);
      }
      return local.count(filter);
    },

    async incrementField(id, field, amount = 1) {
      await ensureConnected();
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findByIdAndUpdate(id, { $inc: { [field]: amount } }, { new: true }).lean();
      }
      return local.incrementField(id, field, amount);
    },

    async findOwnedByEmail(ownerEmail, { sort = { createdAt: -1 } } = {}) {
      const normalized = String(ownerEmail || '').trim().toLowerCase();
      if (!normalized) return [];
      const rows = await this.find({}, { sort });
      return rows.filter((row) => String(row.email || '').trim().toLowerCase() === normalized);
    },

    async findOwnedById(id, ownerEmail) {
      const record = await this.findById(id);
      if (!record) return { record: null, forbidden: false };
      const normalized = String(ownerEmail || '').trim().toLowerCase();
      if (!normalized || String(record.email || '').trim().toLowerCase() !== normalized) {
        return { record: null, forbidden: true };
      }
      return { record, forbidden: false };
    },
  };
}

export const db = {
  products: wrapModel(Models.Product, 'products'),
  blogs: wrapModel(Models.Blog, 'blogs'),
  blogCategories: wrapModel(Models.BlogCategory, 'blogCategories'),
  enquiries: wrapModel(Models.Enquiry, 'enquiries'),
  quotes: wrapModel(Models.Quote, 'quotes'),
  sampleOrders: wrapModel(Models.SampleOrder, 'sampleOrders'),
  orders: wrapModel(Models.Order, 'orders'),
  customBlends: wrapModel(Models.CustomBlend, 'customBlends'),
  plantTours: wrapModel(Models.PlantTour, 'plantTours'),
  buyerUsers: wrapModel(Models.BuyerUser, 'buyerUsers'),
  adminUsers: wrapModel(Models.AdminUser, 'adminUsers'),
  seoSettings: wrapModel(Models.SeoSettings, 'seoSettings'),
  auditLogs: wrapModel(Models.AuditLog, 'auditLogs'),
  batchRecords: wrapModel(Models.BatchRecord, 'batchRecords'),
  crmItems: wrapModel(Models.CrmItem, 'crmItems'),
  messages: wrapModel(Models.Message, 'messages'),
};
