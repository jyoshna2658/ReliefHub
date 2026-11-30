const jwt = require('jsonwebtoken');
const config = require('../config/env');
const prisma = require('../utils/prismaClient');

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      organization: user.organization
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        organization: true,
        isAvailable: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

async function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        organization: true
      }
    });
    req.user = user || null;
  } catch (err) {
    req.user = null;
  }
  next();
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = String(req.user.role).toUpperCase();
    const upperAllowed = allowedRoles.map(r => String(r).toUpperCase());

    if (!upperAllowed.includes(userRole) && userRole !== 'ADMIN') {
      return res.status(403).json({
        error: `Access denied. Requires one of roles: [${upperAllowed.join(', ')}]. Current role: ${userRole}`
      });
    }

    next();
  };
}

module.exports = {
  generateToken,
  authenticateToken,
  optionalAuth,
  requireRoles
};
