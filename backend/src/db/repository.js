import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Models } from '../models/schemas.js';
import { createLocalCollection } from './localStore.js';

let activeMode = env.dbMode;
let dbDegradedReason = '';

/** Safe, credential-free description of why the database is degraded ('' when healthy). */
export function getDbDegradedReason() {
  return dbDegradedReason;
}

export async function connectDatabase() {
  if (env.dbMode === 'mongodb' && env.mongoUri) {
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 5000,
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
      return activeMode;
    }
  }
  activeMode = 'local';
  console.log('[DB] Using local persistent data store (backend/data/neutrazine_db.json)');
  return activeMode;
}

export function getActiveDbMode() {
  return activeMode;
}

function wrapModel(mongooseModel, localName) {
  const local = createLocalCollection(localName);

  return {
    async find(filter = {}, { sort } = {}) {
      if (activeMode === 'mongodb') {
        let query = mongooseModel.find(filter);
        if (sort) query = query.sort(sort);
        return query.lean();
      }
      return local.find(filter, { sort });
    },

    async findOne(filter = {}) {
      if (activeMode === 'mongodb') {
        return mongooseModel.findOne(filter).lean();
      }
      return local.findOne(filter);
    },

    async findById(id) {
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findById(id).lean();
      }
      return local.findById(id);
    },

    async create(payload) {
      if (activeMode === 'mongodb') {
        const created = await mongooseModel.create(payload);
        return created.toObject();
      }
      return local.create(payload);
    },

    async updateById(id, updates) {
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      }
      return local.updateById(id, updates);
    },

    async deleteById(id) {
      if (activeMode === 'mongodb') {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return mongooseModel.findByIdAndDelete(id).lean();
      }
      return local.deleteById(id);
    },

    async count(filter = {}) {
      if (activeMode === 'mongodb') {
        return mongooseModel.countDocuments(filter);
      }
      return local.count(filter);
    },

    async incrementField(id, field, amount = 1) {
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
