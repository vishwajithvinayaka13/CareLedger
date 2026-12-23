const express = require('express');
const router = express.Router();
const { getDB, getNextSequence } = require('../db');
const { hashPassword, verifyPassword, generateSessionToken } = require('../utils/auth');

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function sanitizeUser(user) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

// POST /api/auth/register - Create a new user in MongoDB `users` collection + session
router.post('/register', async (req, res, next) => {
  try {
    const db = await getDB();
    const fullName = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = ['Admin', 'Staff', 'Doctor', 'Receptionist'].includes(req.body.role)
      ? req.body.role
      : 'Staff';

    if (!fullName || !email || password.length < 6) {
      return res.status(400).json({
        error: 'Full name, valid email, and password (at least 6 characters) are required.',
      });
    }

    const existing = await db.collection('users').findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    const userId = await getNextSequence('users');
    const userDoc = {
      user_id: userId,
      full_name: fullName,
      email,
      password_hash: hashPassword(password),
      role,
      created_at: new Date(),
    };
    await db.collection('users').insertOne(userDoc);

    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await db.collection('sessions').insertOne({
      token,
      user_id: userId,
      created_at: new Date(),
      expires_at: expiresAt,
    });

    res.status(201).json({
      token,
      user: sanitizeUser(userDoc),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login - Verify credentials against `users` collection and create session
router.post('/login', async (req, res, next) => {
  try {
    const db = await getDB();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await db.collection('users').findOne({ email });
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await db.collection('sessions').insertOne({
      token,
      user_id: user.user_id,
      created_at: new Date(),
      expires_at: expiresAt,
    });

    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me - Validate current session token against `sessions` + `users`
router.get('/me', async (req, res, next) => {
  try {
    const db = await getDB();
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const session = await db.collection('sessions').findOne({
      token,
      expires_at: { $gt: new Date() },
    });
    if (!session) {
      return res.status(401).json({ error: 'Session expired or invalid.' });
    }

    const user = await db.collection('users').findOne({ user_id: session.user_id });
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout - Delete session from `sessions` collection
router.post('/logout', async (req, res, next) => {
  try {
    const db = await getDB();
    const token = extractToken(req);
    if (token) {
      await db.collection('sessions').deleteOne({ token });
    }
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
