import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/api-error.js';
import { logger } from '../../utils/logger.js';

export async function authenticateUser(email, password) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  logger.info({ email: normalizedEmail }, 'Authenticating user login attempt');

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || !user.isActive) {
    logger.warn({ email: normalizedEmail }, 'Login failed: User not found or inactive');
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    logger.warn({ email: normalizedEmail }, 'Login failed: Password mismatch');
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = user.generateAuthToken();
  logger.info({ email: normalizedEmail, role: user.role }, 'User authenticated successfully');

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
    },
  };
}

export async function createNewUser(userData) {
  const normalizedEmail = userData.email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('A user with this email already exists');
  }

  const passwordHash = await User.hashPassword(userData.password);
  const user = await User.create({
    name: userData.name,
    email: normalizedEmail,
    passwordHash,
    role: userData.role,
    phone: userData.phone || '',
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function fetchAllUsers() {
  return User.find().select('-passwordHash').sort({ createdAt: -1 });
}

export async function fetchUserById(userId) {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
}

export async function updateExistingUser(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (updates.email && updates.email !== user.email) {
    const normalized = updates.email.toLowerCase().trim();
    const duplicate = await User.findOne({ email: normalized, _id: { $ne: userId } });
    if (duplicate) throw ApiError.conflict('Email is already taken');
    user.email = normalized;
  }

  if (updates.name) user.name = updates.name;
  if (updates.role) user.role = updates.role;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.isActive !== undefined) user.isActive = updates.isActive;

  if (updates.password) {
    user.passwordHash = await User.hashPassword(updates.password);
  }

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    isActive: user.isActive,
  };
}

export async function deleteUserById(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  await User.findByIdAndDelete(userId);
  return { message: 'User deleted successfully' };
}
