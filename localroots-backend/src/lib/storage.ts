import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

/** Storage interface: swap LocalDiskStorage for S3 / Cloudflare R2 / Supabase Storage later without touching routes. */
export interface Storage {
  put(key: string, data: Buffer): Promise<void>;
  remove(key: string): Promise<void>;
  urlFor(key: string): string;
}

export class LocalDiskStorage implements Storage {
  readonly root = path.resolve(config.UPLOAD_DIR);
  private resolve(key: string) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error('invalid storage key');   // path-traversal guard
    return full;
  }
  async put(key: string, data: Buffer) {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data, { flag: 'wx' });
  }
  async remove(key: string) { await fs.rm(this.resolve(key), { force: true }); }
  urlFor(key: string) { return `${config.API_URL.replace(/\/$/, '')}/uploads/${key}`; }
}
export const storage: Storage = new LocalDiskStorage();
