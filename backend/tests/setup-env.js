// Runs before the app is imported: isolated data dir + known admin password for tests.
import os from 'os';
import path from 'path';
import fs from 'fs';

process.env.NZ_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'nz-test-'));
process.env.ADMIN_PASSWORD = 'TestOnly#Admin2026';
