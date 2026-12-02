import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORS_ORIGIN, PORT } from './config.js';
import './db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import dataRoutes from './routes/data.js';

const app = express();
app.use(helmet());


const allowedOrigins = [
  'http://localhost:5173',
  'https://tspi.onrender.com',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error('Blocked CORS origin:', origin);
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// app.use(cors({ origin: CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api', dataRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// Optional: serve the built React app from the same server (npm run build in client/)
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));   // lets React Router handle deep links
}

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Something went wrong on the server.' }); });
// app.listen(PORT, () => console.log(`SteelDesk API on http://localhost:${PORT}`));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SteelDesk API running on port ${PORT}`);
});
