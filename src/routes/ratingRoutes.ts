import { Router, Request, Response } from 'express';
import { createRating, getRatingsByEntity1Id, countRatingsByEntity1Ids } from '../services/ratingService';
import { validateRatingCreate, validateCountsRequest } from '../validators/ratingValidator';
import { checkEntity1Exists } from '../services/entity1Service';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.post('/api/entity3', asyncHandler(async (req: Request, res: Response) => {
  const validation = validateRatingCreate(req.body);
  if (!validation.valid) {
    return res.status(400).json({ errors: validation.errors });
  }

  const entity1Id = req.body.entity1Id;
  
  let exists: boolean;
  try {
    exists = await checkEntity1Exists(entity1Id);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'unknown error';
    if (errorMessage.includes('unavailable')) {
      const appError: AppError = new Error('Entity1 service is unavailable. Please ensure the service is running.');
      appError.statusCode = 503;
      appError.details = errorMessage;
      throw appError;
    }
    throw error;
  }
  
  if (!exists) {
    return res.status(400).json({ error: 'Entity1 with provided entity1Id does not exist' });
  }

  const rating = await createRating(req.body);
  return res.status(201).json(rating);
}));

router.get('/api/entity3', asyncHandler(async (req: Request, res: Response) => {
  const entity1Id = req.query.entity1Id as string;
  
  if (!entity1Id || typeof entity1Id !== 'string' || entity1Id.trim() === '') {
    return res.status(400).json({ error: 'entity1Id query parameter is required' });
  }

  const from = req.query.from ? parseInt(req.query.from as string, 10) : 0;
  const size = req.query.size ? parseInt(req.query.size as string, 10) : 10;

  if (isNaN(from) || from < 0) {
    return res.status(400).json({ error: 'from must be a non-negative integer' });
  }

  if (isNaN(size) || size < 1) {
    return res.status(400).json({ error: 'size must be a positive integer' });
  }

  const MAX_SIZE = 1000;
  if (size > MAX_SIZE) {
    return res.status(400).json({ error: `size must not exceed ${MAX_SIZE}` });
  }

  const ratings = await getRatingsByEntity1Id(entity1Id, from, size);
  return res.status(200).json(ratings);
}));

router.post('/api/entity3/_counts', asyncHandler(async (req: Request, res: Response) => {
  const validation = validateCountsRequest(req.body);
  if (!validation.valid) {
    return res.status(400).json({ errors: validation.errors });
  }

  const counts = await countRatingsByEntity1Ids(req.body.entity1Ids);
  return res.status(200).json(counts);
}));

export default router;

