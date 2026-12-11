const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDB } = require('./config/db');
const { getEnv } = require('./config/env');
const { verifyToken } = require('./utils/jwt');
const { setSocketIO } = require('./services/realtimeService');

async function startServer() {
  const { port, clientUrl } = getEnv();
  await connectDB();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: clientUrl.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      const decoded = verifyToken(token);
      socket.user = decoded;
      return next();
    } catch (err) {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.restaurantId) {
      socket.join(`restaurant:${String(socket.user.restaurantId)}`);
    }
  });

  setSocketIO(io);

  server.listen(port, () => {
    console.log(`[DineQR] Server running on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('[DineQR] Failed to start server:', err);
  process.exit(1);
});
