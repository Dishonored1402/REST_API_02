import { Request, Response, NextFunction } from 'express';
import jwt, { Secret } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: number;
        username: string;
      };
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret: Secret = process.env.JWT_SECRET || 'default_secret';
    const payload = jwt.verify(token, secret) as unknown as { sub: number; username: string };
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};