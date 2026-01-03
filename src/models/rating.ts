//інтерфейс для ratingу 
export interface Rating {
  _id?: string;
  entity1Id: string;
  value: number;
  comment?: string;
  createdAt: Date;
}

export interface RatingCreateRequest {
  entity1Id: string;
  value: number;
  comment?: string;
  createdAt?: string;
}

