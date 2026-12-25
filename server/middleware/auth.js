const crypto = require('crypto');

// Strong ephemeral fallback if AUTH_SECRET isn't configured in development
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
let warnedMissingSecret = false;

function getSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (!warnedMissingSecret && process.env.NODE_ENV === 'production') {
    console.warn('⚠ AUTH_SECRET is not set in production. Sessions will reset on restart.');
    warnedMissingSecret = true;
  }
  return process.env.AUTH_SECRET || EPHEMERAL_SECRET;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, storedHash, salt) {
  if (!password || !storedHash || !salt) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Optional auth middleware: attaches req.user if a valid Bearer token is present,
 * otherwise lets guest/demo mode continue seamlessly (req.user = null).
 */
function attachUser(req, res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const decoded = verifyToken(token);
    if (decoded?.userId) {
      req.user = { id: decoded.userId, email: decoded.email };
    } else {
      req.user = null;
    }
  } else {
    req.user = null;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in to continue.',
    });
  }
  next();
}

function getOwnerFilter(req) {
  if (req.user?.id) {
    return { userId: req.user.id };
  }
  return { $or: [{ userId: null }, { userId: { $exists: false } }] };
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  attachUser,
  requireAuth,
  getOwnerFilter,
};

