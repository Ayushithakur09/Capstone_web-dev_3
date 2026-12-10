import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import bootstrapRoutes from './routes/bootstrap.js';
import destinationRoutes from './routes/destinations.js';
import packageRoutes from './routes/packages.js';
import tripRoutes from './routes/trips.js';
import bookingRoutes from './routes/bookings.js';
import reviewRoutes from './routes/reviews.js';
import savedRoutes from './routes/saved.js';
import userRoutes from './routes/users.js';

export function createApp() { 
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({
  // origin: 'http://localhost:5173', // Can also be an array of strings/RegEx or a function
  // Can also be an array of strings/RegEx or a function
  origin: 'https://capstoneweb-dev3-frontendupdated-1uh55246j-ayushi-00eb.vercel.app', // Can also be an array of strings/RegEx or a function
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
  }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/bootstrap', bootstrapRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/packages', packageRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/saved', savedRoutes);
  app.use('/api/users', userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.get('/', (req,res)=>{
    res.send("welcome to backend")
  })

  return app;
}
