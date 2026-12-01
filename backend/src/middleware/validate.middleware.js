import { ApiError } from '../utils/api-error.js';

export function validate(schema) {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.validated = parsed;
      next();
    } catch (err) {
      const errors = err.errors?.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })) || [err.message];
      next(ApiError.badRequest('Request validation failed', errors));
    }
  };
}
