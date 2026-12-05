import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? '0.0.0.0';
const app = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(
    `[DataShadow Server] Zero-PII API listening on http://${HOST}:${PORT} (${process.env.NODE_ENV ?? 'development'})`,
  );
});

function shutdown(signal) {
  console.log(`[DataShadow Server] Received ${signal}; shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
