import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const digest = (value: string) => createHash('sha256').update(value).digest();

export const requireReconnectSecret = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const secret = process.env.RECONNECT_SECRET;
  const authorization = req.get('authorization') ?? '';

  if (
    !secret ||
    !timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))
  ) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  next();
};
