const bcrypt = require('bcryptjs');
const prisma = require('../utils/prismaClient');
const { generateToken } = require('../middleware/auth');
const { logAudit } = require('../middleware/audit');

async function register(req, res) {
  try {
    const { name, phone, email, password, role = 'CITIZEN', organization } = req.body;

    if (!name || !password) {
      return res.status(400).json({ error: 'Name and password are required' });
    }

    if (!phone && !email) {
      return res.status(400).json({ error: 'Either phone number or email is required' });
    }

    // Check existing
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          phone ? { phone } : undefined,
          email ? { email } : undefined
        ].filter(Boolean)
      }
    });

    if (existing) {
      return res.status(409).json({ error: 'User with this phone or email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const validRoles = ['CITIZEN', 'VOLUNTEER', 'COORDINATOR', 'ADMIN'];
    const userRole = validRoles.includes(String(role).toUpperCase()) ? String(role).toUpperCase() : 'CITIZEN';

    const user = await prisma.user.create({
      data: {
        name,
        phone,
        email,
        password: hashedPassword,
        role: userRole,
        organization
      }
    });

    const token = generateToken(user);

    return res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        organization: user.organization
      }
    });
  } catch (error) {
    console.error('[Register Error]', error);
    return res.status(500).json({ error: 'Internal server error during registration' });
  }
}

async function login(req, res) {
  try {
    const { identifier, password } = req.body; // phone, email, or demo identifier

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identifier (phone/email) and password are required' });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: identifier },
          { email: identifier }
        ]
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid phone/email or password' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid phone/email or password' });
    }

    const token = generateToken(user);

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        organization: user.organization
      }
    });
  } catch (error) {
    console.error('[Login Error]', error);
    return res.status(500).json({ error: 'Internal server error during login' });
  }
}

async function getMe(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        household: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        organization: user.organization,
        household: user.household
      }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch user profile' });
  }
}

/**
 * 1-Click Demo Login to switch roles instantly
 */
async function demoLogin(req, res) {
  try {
    const { role = 'CITIZEN' } = req.body;
    const targetRole = String(role).toUpperCase();

    let user = await prisma.user.findFirst({
      where: { role: targetRole }
    });

    if (!user) {
      // Create on the fly if not seeded
      const hashedPassword = await bcrypt.hash('relief123', 10);
      user = await prisma.user.create({
        data: {
          name: `Demo ${targetRole.charAt(0) + targetRole.slice(1).toLowerCase()}`,
          email: `${targetRole.toLowerCase()}@reliefhub.org`,
          phone: `+91980000000${targetRole.length}`,
          password: hashedPassword,
          role: targetRole,
          organization: targetRole === 'COORDINATOR' ? 'Tamil Nadu Disaster Response Force' : null
        }
      });
    }

    const token = generateToken(user);
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        organization: user.organization
      }
    });
  } catch (error) {
    console.error('[Demo Login Error]', error);
    return res.status(500).json({ error: 'Demo switch failed' });
  }
}

module.exports = {
  register,
  login,
  getMe,
  demoLogin
};
