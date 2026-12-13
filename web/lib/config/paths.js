import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
);

export const WEB_ROOT = path.resolve(__dirname, '../..');

export const DATA_DIR = process.env.NZ_DATA_DIR
  ? process.env.NZ_DATA_DIR
  : IS_SERVERLESS
    ? path.join(os.tmpdir(), 'nutragen-data')
    : path.join(WEB_ROOT, 'data');

export const UPLOAD_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nutragen-uploads')
  : path.join(WEB_ROOT, 'uploads');

export function ensureDirSafe(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}
