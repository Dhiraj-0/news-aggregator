const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'users.json');

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
  catch { return { users: [], reporters: [], articles: [], admins: [] }; }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Seed default admin + reporter on first load
(function seedDefaults() {
  const data = readData();

  // Ensure admins array exists
  if (!data.admins) data.admins = [];

  // Seed admin
  const existingAdmin = data.admins.find(a => a.email === 'admin@newsflow.com');
  if (!existingAdmin) {
    data.admins.push({
      id: 'admin_001',
      name: 'Super Admin',
      email: 'admin@newsflow.com',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      createdAt: new Date().toISOString()
    });
    console.log('🔑 Default admin seeded: admin@newsflow.com / admin123');
  }

  // Seed reporter (existing logic)
  const defaultReporter = data.reporters.find(r => r.email === 'reporter@newsflow.com');
  if (defaultReporter && defaultReporter.password === '$2a$10$placeholder') {
    defaultReporter.password = bcrypt.hashSync('reporter123', 10);
    console.log('🔑 Default reporter seeded: reporter@newsflow.com / reporter123');
  }

  writeData(data);
})();

// POST /api/auth/register - User registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const data = readData();
    const exists = data.users.find(u => u.email === email.toLowerCase());
    if (exists) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: 'user_' + Date.now(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'user',
      createdAt: new Date().toISOString()
    };

    data.users.push(user);
    writeData(data);

    const token = generateToken(user);
    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login - Login for users, reporters, AND admins
router.post('/login', async (req, res) => {
  try {
    const { email, password, role = 'user' } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const data = readData();
    let pool;
    if (role === 'admin') pool = data.admins || [];
    else if (role === 'reporter') pool = data.reporters;
    else pool = data.users;

    const account = pool.find(a => a.email === email.toLowerCase().trim());

    if (!account) {
      const msg = role === 'admin' ? 'Invalid admin credentials'
                : role === 'reporter' ? 'Invalid reporter credentials'
                : 'Invalid email or password';
      return res.status(401).json({ error: msg });
    }

    const valid = await bcrypt.compare(password, account.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(account);
    res.json({
      token,
      user: { id: account.id, name: account.name, email: account.email, role: account.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me - Get current user info
router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
