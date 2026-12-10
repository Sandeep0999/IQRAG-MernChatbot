import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from './errorMiddleware.js';

/**
 * JWT authentication middleware.
 * Reads the Bearer token from the Authorization header, verifies it,
 * confirms the user still exists, and attaches req.userId and req.user.
 */
export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please provide a Bearer token.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.userId) {
      throw new AppError('Invalid authentication token payload.', 401);
    }

    const user = await User.findById(decoded.userId).select('_id name email');
    if (!user) {
      throw new AppError('User belonging to this token no longer exists.', 401);
    }

    req.userId = user._id.toString();
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token.', 401));
    }
    return next(error);
  }
}
