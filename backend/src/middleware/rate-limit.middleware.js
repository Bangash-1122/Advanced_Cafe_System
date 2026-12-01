import rateLimit from 'express-rate-limit';

// General API (150 req/min per SRS Page 10)
export const standardLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please slow down.',
  },
});

// Login limiter (15 attempts/15 min per SRS Page 10)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes.',
  },
});

// Public QR Orders (8 orders/min per IP + tableNumber per SRS Page 10)
export const qrOrderLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}_${req.body?.tableNumber || req.body?.tableCode || 'unknown'}`,
  message: {
    success: false,
    message: 'Too many orders placed for this table. Please wait a minute before reordering.',
  },
});
