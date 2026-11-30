const fs = require('fs');
const path = require('path');
const config = require('../config/env');

// Ensure local upload directory exists
const uploadDirectory = path.resolve(config.uploadDir);
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

/**
 * Storage Adapter Interface:
 * - saveFile({ buffer, filename, mimetype }) -> Promise<{ url: string, key: string }>
 * - deleteFile(key) -> Promise<boolean>
 * - getFileUrl(key) -> string
 */
class LocalStorageAdapter {
  constructor(baseDir) {
    this.baseDir = baseDir;
  }

  async saveFile({ buffer, filename, mimetype }) {
    const cleanFilename = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const filePath = path.join(this.baseDir, cleanFilename);
    await fs.promises.writeFile(filePath, buffer);
    return {
      url: `/uploads/${cleanFilename}`,
      key: cleanFilename
    };
  }

  async deleteFile(key) {
    const filePath = path.join(this.baseDir, key);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      return true;
    }
    return false;
  }

  getFileUrl(key) {
    return `/uploads/${key}`;
  }
}

class S3StorageAdapter {
  constructor() {
    // Drop-in implementation when AWS SDK is configured
    console.log('[StorageAdapter] Initialized S3 storage adapter placeholder');
  }

  async saveFile({ buffer, filename, mimetype }) {
    console.warn('[StorageAdapter] S3 upload called - falling back to local simulation');
    const local = new LocalStorageAdapter(uploadDirectory);
    return local.saveFile({ buffer, filename, mimetype });
  }

  async deleteFile(key) {
    return true;
  }

  getFileUrl(key) {
    return `https://${process.env.AWS_S3_BUCKET || 'reliefhub'}.s3.amazonaws.com/${key}`;
  }
}

function createStorageAdapter() {
  switch (config.storageType.toLowerCase()) {
    case 's3':
      return new S3StorageAdapter();
    case 'local':
    default:
      return new LocalStorageAdapter(uploadDirectory);
  }
}

const storageAdapter = createStorageAdapter();

module.exports = {
  storageAdapter,
  LocalStorageAdapter,
  S3StorageAdapter,
  uploadDirectory
};
