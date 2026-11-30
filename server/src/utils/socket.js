const { Server } = require('socket.io');

let io = null;

function initSocket(server, corsOrigin) {
  io = new Server(server, {
    cors: {
      origin: corsOrigin || '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    // Join zone or user room
    socket.on('join_zone', (zoneName) => {
      socket.join(`zone_${zoneName}`);
    });

    socket.on('join_tracking', (trackingId) => {
      socket.join(`tracking_${trackingId}`);
    });

    socket.on('volunteer_location_update', (data) => {
      // Broadcast live volunteer location to coordinators and tracking citizens
      io.emit('volunteer_location_changed', data);
    });
  });

  return io;
}

function getIo() {
  return io;
}

function broadcastEvent(eventName, payload) {
  if (io) {
    io.emit(eventName, payload);
  }
}

module.exports = {
  initSocket,
  getIo,
  broadcastEvent
};
