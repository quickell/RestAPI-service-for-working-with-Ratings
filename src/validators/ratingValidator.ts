import { RatingCreateRequest } from '../models/rating';

export interface ValidationError {
  field: string;
  message: string;
}

export interface RatingCreateData {
  entity1Id?: unknown;
  value?: unknown;
  comment?: unknown;
  createdAt?: unknown;
}

export function validateRatingCreate(data: unknown): { valid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  if (!data || typeof data !== 'object') {
    errors.push({ field: 'body', message: 'Request body must be an object' });
    return { valid: false, errors };
  }

  const body = data as RatingCreateData;

  if (!body.entity1Id || typeof body.entity1Id !== 'string' || body.entity1Id.trim() === '') {
    errors.push({ 
      field: 'entity1Id', 
      message: 'entity1Id is required and must be a non-empty string' 
    });
  }

  if (body.value === undefined || body.value === null) {
    errors.push({ field: 'value', message: 'value is required' });
  } else if (typeof body.value !== 'number' || !Number.isInteger(body.value) || body.value < 1 || body.value > 5) {
    errors.push({ field: 'value', message: 'value must be an integer between 1 and 5' });
  }

  if (body.comment !== undefined && body.comment !== null && typeof body.comment !== 'string') {
    errors.push({ field: 'comment', message: 'comment must be a string if provided' });
  }

  if (body.comment !== undefined && body.comment !== null && typeof body.comment === 'string' && body.comment.length > 10000) {
    errors.push({ field: 'comment', message: 'comment must not exceed 10000 characters' });
  }

  if (body.createdAt !== undefined && body.createdAt !== null) {
    if (typeof body.createdAt !== 'string') {
      errors.push({ field: 'createdAt', message: 'createdAt must be a string' });
    } else {
      const date = new Date(body.createdAt);
      if (isNaN(date.getTime())) {
        errors.push({ field: 'createdAt', message: 'createdAt must be a valid date string' });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export interface CountsRequestData {
  entity1Ids?: unknown;
}

const MAX_ENTITY1_IDS_COUNT = 1000;

export function validateCountsRequest(data: unknown): { valid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  if (!data || typeof data !== 'object') {
    errors.push({ field: 'body', message: 'Request body must be an object' });
    return { valid: false, errors };
  }

  const body = data as CountsRequestData;

  if (!body.entity1Ids || !Array.isArray(body.entity1Ids)) {
    errors.push({ field: 'entity1Ids', message: 'entity1Ids is required and must be an array' });
  } else if (body.entity1Ids.length === 0) {
    errors.push({ field: 'entity1Ids', message: 'entity1Ids array cannot be empty' });
  } else if (body.entity1Ids.length > MAX_ENTITY1_IDS_COUNT) {
    errors.push({ field: 'entity1Ids', message: `entity1Ids array cannot contain more than ${MAX_ENTITY1_IDS_COUNT} items` });
  } else {
    body.entity1Ids.forEach((id: unknown, index: number) => {
      if (typeof id !== 'string' || id.trim() === '') {
        errors.push({ field: `entity1Ids[${index}]`, message: 'Each entity1Id must be a non-empty string' });
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

