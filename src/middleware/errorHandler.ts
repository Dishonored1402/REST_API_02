import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import logger from '../logger';

// 404 for any route that didn't match
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({ message: 'Route not found' });
};

// Central error handler. Must be registered LAST, after all routes.
// Express 4 does not catch rejected promises from async handlers automatically,
// so every controller wraps its logic in try/catch and calls next(err) on failure.
// This middleware turns those errors into proper JSON responses instead of
// letting an unhandled rejection crash the process.
export const errorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  logger.error({ err }, 'Unhandled error');

  // Prisma: record to update/delete was not found
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    return res.status(404).json({ message: 'Not found' });
  }

  // Multer: file too large, wrong field name, etc.
  if (err instanceof MulterError) {
    return res.status(400).json({ message: err.message });
  }

  // Custom fileFilter rejection from src/middleware/upload.ts
  if (err instanceof Error && err.message === 'Only image files are allowed') {
    return res.status(400).json({ message: err.message });
  }

  if (err instanceof Error && err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'Not allowed by CORS' });
  }

  res.status(500).json({ message: 'Internal server error' });
};
