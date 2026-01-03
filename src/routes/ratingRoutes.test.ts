import request from 'supertest';
import express from 'express';
import ratingRoutes from './ratingRoutes';
import { getDatabase } from '../config/database';
import { checkEntity1Exists } from '../services/entity1Service';
import { Rating } from '../models/rating';

jest.mock('../services/entity1Service');

const app = express();

app.use(express.json());
app.use(ratingRoutes);

const mockedCheckEntity1Exists = checkEntity1Exists as jest.MockedFunction<typeof checkEntity1Exists>;

beforeEach(async () => {
  const db = getDatabase();
  await db.collection('ratings').deleteMany({});
  jest.clearAllMocks();
});

describe('POST /api/entity3', () => {
  it('should create rating with valid data', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const ratingData = {
      entity1Id: 'entity1',
      value: 5,
      comment: 'Great service'
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(201);

    expect(response.body).toHaveProperty('_id');
    expect(response.body.entity1Id).toBe('entity1');
    expect(response.body.value).toBe(5);
    expect(response.body.comment).toBe('Great service');
    expect(response.body).toHaveProperty('createdAt');
  });

  it('should create rating without createdAt and set it automatically', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const ratingData = {
      entity1Id: 'entity1',
      value: 4
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(201);

    expect(response.body).toHaveProperty('createdAt');
    expect(new Date(response.body.createdAt).getTime()).toBeLessThanOrEqual(Date.now());
  });

  it('should return 400 if entity1Id is missing', async () => {
    const ratingData = {
      value: 5
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if value is missing', async () => {
    const ratingData = {
      entity1Id: 'entity1'
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if value is out of range', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const ratingData = {
      entity1Id: 'entity1',
      value: 6
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if Entity1 does not exist', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(false);

    const ratingData = {
      entity1Id: 'nonexistent',
      value: 5
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(400);

    expect(response.body).toHaveProperty('error');
    
    expect(response.body.error).toContain('does not exist');
  });

  it('should handle very long comment', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const longComment = 'a'.repeat(1000);
    const ratingData = {
      entity1Id: 'entity1',
      value: 5,
      comment: longComment
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(201);

    expect(response.body.comment).toBe(longComment);
  });

  
  it('should handle special characters in entity1Id', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const ratingData = {
      entity1Id: 'entity-123_test',
      value: 5
    };

    const response = await request(app)
      .post('/api/entity3')
      .send(ratingData)
      .expect(201);

    expect(response.body.entity1Id).toBe('entity-123_test');
  });

  it('should handle boundary values for rating', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);

    const minRating = { entity1Id: 'entity1', value: 1 };
    
    const maxRating = { entity1Id: 'entity1', value: 5 };

    const minResponse = await request(app)
      .post('/api/entity3')
      .send(minRating)
      .expect(201);
    expect(minResponse.body.value).toBe(1);

    const maxResponse = await request(app)
      .post('/api/entity3')
      .send(maxRating)
      .expect(201);
    expect(maxResponse.body.value).toBe(5);
  });
});

describe('GET /api/entity3', () => {
  beforeEach(async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);
    const db = getDatabase();
    
    const now = new Date();
    await db.collection<Rating>('ratings').insertMany([
      { entity1Id: 'entity1', value: 5, createdAt: new Date(now.getTime() - 1000) },
      { entity1Id: 'entity1', value: 4, createdAt: new Date(now.getTime() - 2000) },
      { entity1Id: 'entity1', value: 3, createdAt: new Date(now.getTime() - 3000) },
      { entity1Id: 'entity2', value: 5, createdAt: new Date(now.getTime() - 500) }
    ]);
  });

  it('should return 400 if entity1Id is missing or invalid', async () => {
    const response = await request(app)
      .get('/api/entity3')
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });

  it('should retrn only ratings for specified entity1Id', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(3);
    response.body.forEach((rating: Rating) => {
      expect(rating.entity1Id).toBe('entity1');
    });
  });

  it('should return ratings sorted by createdAt descending', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1')
      .expect(200);

    expect(response.body.length).toBeGreaterThan(1);
    for (let i = 0; i < response.body.length - 1; i++) {
      const current = new Date(response.body[i].createdAt).getTime();
      const next = new Date(response.body[i + 1].createdAt).getTime();
      expect(current).toBeGreaterThanOrEqual(next);
    }
  });

  it('should apply pagination with from and size', async () => {
    const response1 = await request(app)
      .get('/api/entity3?entity1Id=entity1&from=0&size=2')
      .expect(200);

    expect(response1.body.length).toBe(2);

    const response2 = await request(app)
      .get('/api/entity3?entity1Id=entity1&from=2&size=2')
      .expect(200);

    expect(response2.body.length).toBe(1);
  });

  it('should return 400 if from is invalid', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1&from=invalid')
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 if size is invalid', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1&size=0')
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });

  it('should handle maximum size parameter', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1&size=1000')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  it('should return 400 if size exceds maximum', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1&size=1001')
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('size must not exceed');
  });

  it('should handle negative from parameter', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=entity1&from=-1')
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });

  it('should handle empty string entity1Id', async () => {
    const response = await request(app)
      .get('/api/entity3?entity1Id=')
      .expect(400);

    expect(response.body).toHaveProperty('error');
  });
});

describe('POST /api/entity3/_counts', () => {
  beforeEach(async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);
    const db = getDatabase();
    
    await db.collection<Rating>('ratings').insertMany([
      { entity1Id: 'entity1', value: 5, createdAt: new Date() },
      { entity1Id: 'entity1', value: 4, createdAt: new Date() },
      { entity1Id: 'entity1', value: 3, createdAt: new Date() },
      { entity1Id: 'entity2', value: 5, createdAt: new Date() },
      { entity1Id: 'entity2', value: 4, createdAt: new Date() }
    ]);
  });

  it('should return correct counts for multiple entity1ids', async () => {
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: ['entity1', 'entity2', 'entity3'] })
      .expect(200);

    expect(response.body).toEqual({
      entity1: 3,
      entity2: 2,
      entity3: 0
    });
  });

  it('should return 0 for entity1Id with no ratings', async () => {
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: ['nonexistent'] })
      .expect(200);

    expect(response.body).toEqual({
      nonexistent: 0
    });
  });

  it('should return 400 if entity1Ids is missing', async () => {
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({})
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if entity1Ids is not an array', async () => {
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: 'not-an-array' })
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if entity1Ids is empty array', async () => {
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: [] })
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should return 400 if entity1Ids array exceeds maximum size', async () => {
    const largeArray = Array.from({ length: 1001 }, (_, i) => `entity${i}`);
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: largeArray })
      .expect(400);

    expect(response.body).toHaveProperty('errors');
  });

  it('should handle duplicate entity1ids in request', async () => {
    mockedCheckEntity1Exists.mockResolvedValue(true);
    const db = getDatabase();
    
    await db.collection<Rating>('ratings').deleteMany({});
    await db.collection<Rating>('ratings').insertMany([
      { entity1Id: 'entity1', value: 5, createdAt: new Date() }
    ]);

    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: ['entity1', 'entity1', 'entity2'] })
      .expect(200);

    expect(response.body.entity1).toBe(1);
    expect(response.body.entity2).toBe(0);
  });

  it('should handle huge array of entity1ids within limit', async () => {
    const largeArray = Array.from({ length: 100 }, (_, i) => `entity${i}`);
    const response = await request(app)
      .post('/api/entity3/_counts')
      .send({ entity1Ids: largeArray })
      .expect(200);

    expect(Object.keys(response.body).length).toBe(100);
    largeArray.forEach(id => {
      expect(response.body).toHaveProperty(id);
    });
  });
});
