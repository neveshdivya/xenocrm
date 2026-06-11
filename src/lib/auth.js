const jwt = require('jsonwebtoken');
const UserRepository = require('./repositories/UserRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'shopperflow-ai-super-secret-key-123456';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

async function getCurrentUser(req) {
  try {
    // 1. Check Authorization header
    let token = '';
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
    
    // 2. Check Cookie header
    if (!token) {
      const cookieHeader = req.headers.get('cookie') || '';
      const match = cookieHeader.match(/token=([^;]+)/);
      if (match) token = match[1];
    }

    if (!token) return null;

    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) return null;

    return await UserRepository.findById(decoded.id);
  } catch (err) {
    console.error("Auth helper error:", err);
    return null;
  }
}

module.exports = {
  signToken,
  verifyToken,
  getCurrentUser
};
