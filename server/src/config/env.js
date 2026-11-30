const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  jwtSecret: process.env.JWT_SECRET || 'reliefhub-emergency-jwt-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  storageType: process.env.STORAGE_TYPE || 'local', // 'local' | 's3' | 'cloudinary'
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
  isProduction: process.env.NODE_ENV === 'production'
};

module.exports = config;
