import { Collection, MongoError } from 'mongodb';
import { getDatabase } from '../config/database';
import { Rating, RatingCreateRequest } from '../models/rating';
import { AppError } from '../middleware/errorHandler';

const COLLECTION_NAME = 'ratings';

function getCollection(): Collection<Rating> {
  return getDatabase().collection<Rating>(COLLECTION_NAME);
}

export async function initializeIndexes(): Promise<void> {
  try {
    const collection = getCollection();
    
    await collection.createIndex(
      { entity1Id: 1, createdAt: -1 },
      { name: 'entity1Id_createdAt_idx' }
    );
    
    await collection.createIndex(
      { entity1Id: 1 },
      { name: 'entity1Id_idx' }
    );
    
    console.log('Database indexes initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database indexes:', error);
  }
}

export async function createRating(data: RatingCreateRequest): Promise<Rating> {
  try {
    const collection = getCollection();
    
    const rating: Rating = {
      entity1Id: data.entity1Id,
      value: data.value,
      comment: data.comment,
      createdAt: data.createdAt ? new Date(data.createdAt) : new Date()
    };

    const result = await collection.insertOne(rating);
    rating._id = result.insertedId.toString();
    
    return rating;
  } catch (error) {
    if (error instanceof MongoError) {
      const dbError: AppError = new Error('Database error occurred while creating rating');
      dbError.statusCode = 500;
      dbError.details = error.message;
      throw dbError;
    }
    throw error;
  }
}

export async function getRatingsByEntity1Id(
  entity1Id: string,
  from: number = 0,
  size: number = 10
): Promise<Rating[]> {
  try {
    const collection = getCollection();
    
    const ratings = await collection
      .find({ entity1Id })
      .sort({ createdAt: -1 })
      .skip(from)
      .limit(size)
      .toArray();

    return ratings.map(rating => ({
      ...rating,
      _id: rating._id?.toString()
    }));
  } catch (error) {
    if (error instanceof MongoError) {
      const dbError: AppError = new Error('Database error occurred while fetching ratings');
      dbError.statusCode = 500;
      dbError.details = error.message;
      throw dbError;
    }
    throw error;
  }
}

export async function countRatingsByEntity1Ids(entity1Ids: string[]): Promise<Record<string, number>> {
  try {
    const collection = getCollection();
    
    const pipeline = [
      {
        $match: {
          entity1Id: { $in: entity1Ids }
        }
      },
      {
        $group: {
          _id: '$entity1Id',
          count: { $sum: 1 }
        }
      }
    ];

    const results = await collection.aggregate(pipeline).toArray();
    
    const countsMap: Record<string, number> = {};
    
    for (const entity1Id of entity1Ids) {
      const found = results.find(r => r._id === entity1Id);
      countsMap[entity1Id] = found ? found.count : 0;
    }

    return countsMap;
  } 
  catch (error) {
    if (error instanceof MongoError) {
      const dbError: AppError = new Error('Database error occurred while counting ratings');
      dbError.statusCode = 500;
      dbError.details = error.message;
      throw dbError;
    }
    
    throw error;
  }
}

