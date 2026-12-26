import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow the configured client origin and any local dev port (5173, 5174, ...).
      callback(null, !origin || origin === allowedOrigin || isLocalDevOrigin(origin));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => res.status(200).json({ success: true, message: 'CareBridge API is running' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;