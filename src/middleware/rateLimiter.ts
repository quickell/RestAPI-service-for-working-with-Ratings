import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const RATE_LIMIT_MAX_REQUESTS = 100;

const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

const store: RateLimitStore = {};

let cleanupInterval: NodeJS.Timeout | null = null;

//якщо клієнт не існує або час перевищує час скидання = створюємо новий запис
export function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const clientIp = req.ip || 'unknown';
  const now = Date.now();
  
  const clientData = store[clientIp];

  if (!clientData || now > clientData.resetTime) {
    store[clientIp] = {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS
    };
    return next();
  }

  if (clientData.count >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests. Please try again later.',
      retryAfter: Math.ceil((clientData.resetTime - now) / 1000)
    });
    return;
  }

  clientData.count++;
  next();
}

function cleanupExpiredEntries(): void {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    if (now > store[key].resetTime) {
      delete store[key];
    }
  });
}

export function startRateLimiterCleanup(): void {
  if (cleanupInterval) {
    return;
  }
  cleanupInterval = setInterval(cleanupExpiredEntries, CLEANUP_INTERVAL_MS);
}

export function stopRateLimiterCleanup(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

startRateLimiterCleanup();

