import { badRequest } from '../utils/http.js';

/** Validates req.body (or another request part) with a zod schema and replaces it with the parsed value. */
export const validate =
  (schema, part = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const first = result.error.issues[0];
      const field = first?.path?.join('.') || 'input';
      return next(badRequest(`${field}: ${first?.message ?? 'is invalid'}`, result.error.issues));
    }
    if (part === 'body') req.body = result.data;
    else req.valid = result.data;
    return next();
  };
