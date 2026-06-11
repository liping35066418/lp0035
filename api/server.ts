import app from './app.js';

const PORT = Number(process.env.PORT) || 8675;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║           TextCraft NLP Service Started                  ║
╠══════════════════════════════════════════════════════════╣
║  Port:     ${PORT}                                           ║
║  URL:      http://localhost:${PORT}                        ║
║  API:      http://localhost:${PORT}/api/v1/health          ║
║  Status:   Running                                        ║
╚══════════════════════════════════════════════════════════╝
  `);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => process.exit(0));
});

export default server;
