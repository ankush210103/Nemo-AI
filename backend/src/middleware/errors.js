import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, `No route for ${req.method} ${req.path}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status ?? 500;
  let message = err.message;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = Object.values(err.errors)[0]?.message ?? 'Invalid data.';
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}.`;
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'That file is too large. Please keep it under 10 MB.';
  } else if (!(err instanceof HttpError) && status === 500) {
    console.error(err);
    message = 'Something went wrong on our side. Please try again.';
  }

  res.status(status).json({
    error: { message, ...(err.details && !env.isProd ? { details: err.details } : {}) },
  });
}
