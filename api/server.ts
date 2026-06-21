/**
 * local server entry file, for local development
 */
import http from 'http';
import app from './app.js';
import { OrderBookWebSocketServer } from './websocket/server.js';
import { getOrderBookData } from './market/dataService.js';

/**
 * start server with port
 */
const PORT = process.env.PORT || 3001;

const server = http.createServer(app);

const wsServer = new OrderBookWebSocketServer(server, getOrderBookData);
wsServer.start();

server.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  wsServer.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  wsServer.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;