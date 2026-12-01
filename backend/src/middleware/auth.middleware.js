import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/api-error.js';

export function requireAuth(req, res, next) {
  // Support token extraction from either Authorization header OR HTTP-only cookie
  let token = null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return next(ApiError.unauthorized('Authentication token missing or invalid'));
  }

  try {
    const secret = process.env.JWT_SECRET || 'cafe_management_super_secret_jwt_key_2026_srs';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (err) {
    return next(ApiError.unauthorized('Invalid or expired authentication token'));
  }
}

/**
 * Role-Based Access Control Guard
 * Roles in SRS: OWNER, MANAGER, CASHIER, WAITER, KITCHEN
 */
export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    const userRole = (req.user.role || '').toUpperCase();
    const normalizedRoles = roles.map((r) => r.toUpperCase());

    if (!normalizedRoles.includes(userRole) && userRole !== 'OWNER') {
      return next(ApiError.forbidden(`Requires one of roles: ${roles.join(', ')}`));
    }
    next();
  };
}
