import crypto from 'crypto';

export function generateCode(prefix) {
  const num = crypto.randomInt(100000, 999999);
  return `${prefix}-${num}`;
}

function isDuplicateKeyError(err) {
  return err?.code === 11000 || err?.codeName === 'DuplicateKey';
}

// Generates a reference code and inserts a document with it, retrying with a fresh
// code if a concurrent request already took it (DB-enforced uniqueness, not just a
// pre-insert check, which is race-prone). Throws if it can't find a free code within
// `attempts` tries — astronomically unlikely at this code space size.
export async function createWithUniqueCode(collection, codeField, prefix, buildPayload, attempts = 5) {
  for (let i = 0; i < attempts; i += 1) {
    const code = generateCode(prefix);
    // Pre-check avoids an unnecessary write attempt (and is the only enforcement at all
    // in local/dev mode, which has no DB-level unique index); the create() call's own
    // duplicate-key error is the real guard against a concurrent-request race in MongoDB.
    const existing = await collection.findOne({ [codeField]: code });
    if (existing) continue;
    try {
      return await collection.create({ ...buildPayload(code), [codeField]: code });
    } catch (err) {
      if (isDuplicateKeyError(err) && i < attempts - 1) continue;
      throw err;
    }
  }
  throw new Error(`Could not generate a unique ${codeField} after ${attempts} attempts`);
}
