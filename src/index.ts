import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import { connectDatabase, closeDatabase } from './config/database';
import { initializeIndexes } from './services/ratingService';
import ratingRoutes from './routes/ratingRoutes';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter, stopRateLimiterCleanup } from './middleware/rateLimiter';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());

const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
};
app.use(cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(rateLimiter);

app.use(ratingRoutes);

app.use(errorHandler);

let server: ReturnType<typeof app.listen> | null = null;

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    console.log('Connected to MongoDB');
    
    await initializeIndexes();
    
    server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

async function gracefulShutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received. Starting graceful shutdown..`);
  
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
    });
  }
  
  stopRateLimiterCleanup();
  
  try {
    await closeDatabase();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error closing database connection:', error);
  }
  
  console.log('Graceful shutdown completed');
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException').catch(() => {
    process.exit(1);
  });
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('Unhandled Rejection:', reason);
  gracefulShutdown('unhandledRejection').catch(() => {
    process.exit(1);
  });
});

startServer();

