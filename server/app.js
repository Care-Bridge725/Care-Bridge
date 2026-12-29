import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Trust the first reverse proxy hop (Render/Railway) so express-rate-limit keys on the real client IP.
app.set('trust proxy', 1);

app.use(helmet());
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow configured CLIENT_URL origins (comma-separated) and any local dev port.
      const normalized = origin ? origin.replace(/\/+$/, '') : '';
      callback(null, !origin || allowedOrigins.includes(normalized) || isLocalDevOrigin(origin));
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