import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../utils/http.js';

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/** Requires a valid "Authorization: Bearer <token>" header and sets req.userId. */
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(unauthorized());
  try {
    req.userId = jwt.verify(token, env.jwtSecret).sub;
    return next();
  } catch {
    return next(unauthorized('Your session has expired. Please sign in again.'));
  }
}
