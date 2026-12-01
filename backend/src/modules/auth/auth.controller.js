import * as authService from './auth.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 12 * 60 * 60 * 1000, // 12 hours
};

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.authenticateUser(email, password);

    // Set HTTP-only Cookie for security
    res.cookie('token', result.token, COOKIE_OPTIONS);

    res.json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  res.clearCookie('token', COOKIE_OPTIONS);
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function getMe(req, res) {
  res.json({
    success: true,
    data: req.user,
  });
}

export async function createUser(req, res, next) {
  try {
    const created = await authService.createNewUser(req.body);
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req, res, next) {
  try {
    const users = await authService.fetchAllUsers();
    res.json({
      success: true,
      data: users,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUser(req, res, next) {
  try {
    const user = await authService.fetchUserById(req.params.id);
    res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const updated = await authService.updateExistingUser(req.params.id, req.body);
    res.json({
      success: true,
      message: 'User updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const result = await authService.deleteUserById(req.params.id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}
