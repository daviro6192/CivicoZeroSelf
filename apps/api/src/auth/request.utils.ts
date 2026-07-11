import { Request } from 'express';

export function extractRequestMeta(req: Request): { ip: string; userAgent: string } {
  const ip = req.ip || '0.0.0.0';
  return { ip, userAgent: (req.headers['user-agent'] as string) || 'unknown' };
}
