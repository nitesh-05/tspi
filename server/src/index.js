import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORS_ORIGIN, PORT } from './config.js';
// import './db.js';
import { initDb } from './db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import dataRoutes from './routes/data.js';

const app = express();
app.use(helmet());

// const corsOptions = {
//   origin: [
//     'http://localhost:5173',
//     'https://tspi-ruby.vercel.app',
//   ],
//   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization'],
//   optionsSuccessStatus: 204,
// };

// app.use(cors(corsOptions));
// app.options('*', cors(corsOptions));

// app.use(cors({ origin: CORS_ORIGIN.split(',') }));

const corsOptions = {
  origin: CORS_ORIGIN.split(',').map(x => x.trim()),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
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

await initDb();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SteelDesk API running on port ${PORT}`);
});
