import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'User email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN'],
      required: true,
      default: 'WAITER',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Compare plain password against stored hash using bcryptjs
 * @param {string} enteredPassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(enteredPassword, this.passwordHash);
};

/**
 * Generate signed JWT authentication token from UserModel
 * @returns {string}
 */
userSchema.methods.generateAuthToken = function () {
  const secret = process.env.JWT_SECRET || 'cafe_management_super_secret_jwt_key_2026_srs';
  const payload = {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
  };
  return jwt.sign(payload, secret, { expiresIn: '12h' });
};

/**
 * Static helper to hash passwords with bcrypt
 * @param {string} password
 * @returns {Promise<string>}
 */
userSchema.statics.hashPassword = async function (password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const User = mongoose.model('User', userSchema);
