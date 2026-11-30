const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const requestRoutes = require('./routes/requestRoutes');
const householdRoutes = require('./routes/householdRoutes');
const alertRoutes = require('./routes/alertRoutes');
const auditRoutes = require('./routes/auditRoutes');
const zoneRoutes = require('./routes/zoneRoutes');
const { uploadDirectory } = require('./adapters/storageAdapter');

const app = express();

// Middlewares
app.use(cors({
  origin: config.corsOrigin,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving
app.use('/uploads', express.static(uploadDirectory));

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    platform: 'ReliefHub Emergency Resource Coordination Platform',
    mode: config.nodeEnv,
    storage: config.storageType,
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/household', householdRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/zones', zoneRoutes);


// Serve built React client in production/single-service deployment
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  console.log(`[ReliefHub Server] Serving client SPA from ${clientDistPath}`);
  app.use(express.static(clientDistPath));
  
  // SPA Fallback for client routing
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'ReliefHub API Server is running. Frontend build not detected at client/dist. Run "npm run build" to compile frontend for production or use Vite dev server.',
      healthCheck: '/api/health'
    });
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Server Error]', err);
  res.status(500).json({ error: 'Internal server error: ' + (err.message || 'Unknown') });
});

module.exports = app;
