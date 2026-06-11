import express from 'express';
import cors from 'cors';
import routes from './routes/api.js';
import { initDatabase } from './config/database.js';
import {
  requestIdMiddleware,
  loggerMiddleware,
  notFoundHandler,
  errorHandler
} from './middleware/common.js';

const app = express();

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true,
  maxAge: 86400
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(requestIdMiddleware);
app.use(loggerMiddleware);

app.use('/api/v1', routes);

app.get('/api', (_req, res) => {
  res.json({
    name: 'TextCraft NLP Service',
    version: '1.0.0',
    endpoints: {
      process: '/api/v1/{polish|rewrite|restructure}',
      style: '/api/v1/style-transfer',
      history: '/api/v1/history',
      tags: '/api/v1/tags',
      health: '/api/v1/health'
    }
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

initDatabase();

export default app;
