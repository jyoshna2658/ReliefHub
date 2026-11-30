const http = require('http');
const app = require('./app');
const config = require('./config/env');
const { initSocket } = require('./utils/socket');

const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server, config.corsOrigin);

server.listen(config.port, () => {
  console.log(`====================================================`);
  console.log(` ReliefHub Emergency Resource Coordination Platform `);
  console.log(` Server active on port: ${config.port}`);
  console.log(` Environment: ${config.nodeEnv}`);
  console.log(` Storage Adapter: ${config.storageType}`);
  console.log(` Database: ${config.databaseUrl.startsWith('postgres') ? 'PostgreSQL' : 'SQLite'}`);
  console.log(`====================================================`);
});
