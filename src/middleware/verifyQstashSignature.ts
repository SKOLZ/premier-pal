import { Receiver } from '@upstash/qstash';
import type { NextFunction, Request, Response } from 'express';

// Expects the raw body (express.raw) and replaces it with the parsed JSON.
export const verifyQstashSignature = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  const signature = req.get('upstash-signature');
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';

  if (!currentSigningKey || !nextSigningKey) {
    console.error('QStash signing keys are not set; rejecting the request');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!signature) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const receiver = new Receiver({ currentSigningKey, nextSigningKey });
    await receiver.verify({
      signature,
      body: rawBody,
      // Must match the destination used when the schedule is created
      url: `${process.env.WEBHOOK_URL}/tournament-reminder`,
    });
  } catch (error) {
    console.warn('Rejected QStash request:', error);
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    req.body = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  next();
};
