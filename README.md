# REST API service for working with Ratings

REST API service for working with Ratings built with Node.js, TypeScript, and MongoDB.

## Description

The service provides REST API for managing ratings that are related to Entity 1 through a "many-to-one" relationship. Each rating contains a value, optional comment, and automatically assigned creation date.

## Technologies

- **Node.js** + **TypeScript** - core stack
- **Express.js** - web framework
- **MongoDB** - database
- **Jest** - testing
- **Axios** - HTTP client for Entity1 service integration

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the project root:

```env
PORT=...
MONGODB_URI=mongodb://localhost:...
MONGODB_DB_NAME=entity3_db
ENTITY1_SERVICE_URL=http://localhost:....
ENTITY1_CHECK_ENDPOINT=/api/clients
CORS_ORIGIN=*
```

## Running

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

### Testing
```bash
npm test
```
## .gitignore

node_modules/
dist/
.env
*.log
.DS_Store
coverage/
.idea/
.vscode/


## API Endpoints

### POST /api/entity3

Creates a new rating.

**Request Body:**
```json
{
  "entity1Id": "string",
  "value": 1-5,
  "comment": "string (optional)",
  "createdAt": "ISO date string (optional)"
}
```

**Response:** 201 Created
```json
{
  "_id": "string",
  "entity1Id": "string",
  "value": 5,
  "comment": "string",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**Features:**
- Validates required fields and their format
- Checks Entity1 existence via external service
- Automatically sets `createdAt` if not provided

### GET /api/entity3

Returns a list of ratings for the specified Entity1.

**Query Parameters:**
- `entity1Id` (required) - Entity1 ID
- `from` (optional, default: 0) - pagination offset
- `size` (optional, default: 10, max: 1000) - number of items

**Response:** 200 OK
```json
[
  {
    "_id": "string",
    "entity1Id": "string",
    "value": 5,
    "comment": "string",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

**Features:**
- Sorted by creation time descending (newest first)
- Pagination via `from` and `size`

### POST /api/entity3/_counts

Returns the count of ratings for each Entity1.

**Request Body:**
```json
{
  "entity1Ids": ["id1", "id2", "id3"]
}
```

**Response:** 200 OK
```json
{
  "id1": 5,
  "id2": 2,
  "id3": 0
}
```

**Features:**
- Uses MongoDB aggregation pipeline (does not load full objects)
- Returns 0 for non-existent Entity1

## Project Structure

```
src/
├── config/          # Database configuration
├── constants/       # Constants
├── middleware/      # Express middleware
├── models/          # TypeScript models
├── routes/          # API routes
├── services/        # Business logic
├── test/            # Test setup
└── validators/      # Data validation
```

## Testing

The project includes integration tests for all endpoints (27 tests).

```bash
npm test
```

Tests use MongoDB Memory Server for isolated testing without a real database.

## Implementation Features

- **TypeScript** with strict mode for type safety
- **Graceful shutdown** for proper application termination
- **Rate limiting** for overload protection
- **Automatic MongoDB indexes** for query optimization
- **Error handling** with proper HTTP status codes
- **Input validation** for all incoming data

## Requirements

- Node.js 18+
- MongoDB 4.4+
- Access to Entity1 service (or set `SKIP_ENTITY1_CHECK=true` for development)

## License

ISC


Created with love by Danylo Rechkin ("quickell") <3
