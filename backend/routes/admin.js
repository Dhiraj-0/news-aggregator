const express = require('express');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'users.json');

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
  catch { return { users: [], reporters: [], articles: [], admins: [] }; }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// All admin routes require auth + admin role
router.use(authMiddleware, adminOnly);

// ==================== DASHBOARD STATS ====================
router.get('/stats', (req, res) => {
  const data = readData();
  const articles = data.articles || [];
  const today = new Date().toDateString();
  
  res.json({
    totalUsers: (data.users || []).length,
    totalReporters: (data.reporters || []).length,
    totalArticles: articles.length,
    pendingArticles: articles.filter(a => a.status === 'pending').length,
    approvedArticles: articles.filter(a => a.status !== 'rejected' && a.status !== 'pending').length,
    rejectedArticles: articles.filter(a => a.status === 'rejected').length,
    todayArticles: articles.filter(a => new Date(a.publishedAt).toDateString() === today).length,
    categories: [...new Set(articles.map(a => a.category))].length
  });
});

// ==================== REPORTER MANAGEMENT ====================

// GET /api/admin/reporters - List all reporters
router.get('/reporters', (req, res) => {
  const data = readData();
  const reporters = (data.reporters || []).map(r => ({
    id: r.id, name: r.name, email: r.email, role: r.role, createdAt: r.createdAt,
    articleCount: (data.articles || []).filter(a => a.reporterId === r.id).length
  }));
  res.json({ reporters });
});

// POST /api/admin/reporters - Create a new reporter
router.post('/reporters', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const data = readData();
    const exists = data.reporters.find(r => r.email === email.toLowerCase().trim());
    if (exists) {
      return res.status(409).json({ error: 'Reporter with this email already exists' });
    }

    const reporter = {
      id: 'reporter_' + Date.now(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 10),
      role: 'reporter',
      createdAt: new Date().toISOString()
    };

    data.reporters.push(reporter);
    writeData(data);

    res.status(201).json({
      message: 'Reporter created successfully',
      reporter: { id: reporter.id, name: reporter.name, email: reporter.email, createdAt: reporter.createdAt }
    });
  } catch (err) {
    console.error('Create reporter error:', err);
    res.status(500).json({ error: 'Failed to create reporter' });
  }
});

// PUT /api/admin/reporters/:id - Edit a reporter
router.put('/reporters/:id', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const data = readData();
    const reporter = data.reporters.find(r => r.id === req.params.id);
    if (!reporter) return res.status(404).json({ error: 'Reporter not found' });

    if (name) reporter.name = name.trim();
    if (email) {
      const dup = data.reporters.find(r => r.email === email.toLowerCase().trim() && r.id !== req.params.id);
      if (dup) return res.status(409).json({ error: 'Email already in use' });
      reporter.email = email.toLowerCase().trim();
    }
    if (password && password.length >= 6) {
      reporter.password = await bcrypt.hash(password, 10);
    }

    writeData(data);
    res.json({ message: 'Reporter updated', reporter: { id: reporter.id, name: reporter.name, email: reporter.email } });
  } catch (err) {
    console.error('Update reporter error:', err);
    res.status(500).json({ error: 'Failed to update reporter' });
  }
});

// DELETE /api/admin/reporters/:id - Delete a reporter
router.delete('/reporters/:id', (req, res) => {
  const data = readData();
  const idx = data.reporters.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Reporter not found' });
  data.reporters.splice(idx, 1);
  writeData(data);
  res.json({ message: 'Reporter deleted' });
});

// ==================== ARTICLE MANAGEMENT ====================

// GET /api/admin/articles - List all articles with filters
router.get('/articles', (req, res) => {
  const { status, category, search } = req.query;
  const data = readData();
  let articles = data.articles || [];

  if (status && status !== 'all') {
    if (status === 'approved') articles = articles.filter(a => a.status !== 'pending' && a.status !== 'rejected');
    else articles = articles.filter(a => a.status === status);
  }
  if (category && category !== 'all') {
    articles = articles.filter(a => a.category === category);
  }
  if (search) {
    const q = search.toLowerCase();
    articles = articles.filter(a => 
      (a.title && a.title.toLowerCase().includes(q)) ||
      (a.author && a.author.toLowerCase().includes(q)) ||
      (a.location && a.location.toLowerCase().includes(q))
    );
  }

  res.json({
    articles: articles.map(a => ({
      ...a,
      status: a.status || 'approved' // legacy articles are approved
    })),
    total: articles.length
  });
});

// PUT /api/admin/articles/:id/status - Approve/Reject article
router.put('/articles/:id/status', (req, res) => {
  const { status } = req.body; // 'approved' or 'rejected'
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const data = readData();
  const article = (data.articles || []).find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Article not found' });
  article.status = status;
  writeData(data);
  res.json({ message: `Article ${status}`, article });
});

// DELETE /api/admin/articles/:id - Delete article
router.delete('/articles/:id', (req, res) => {
  const data = readData();
  const idx = (data.articles || []).findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Article not found' });
  data.articles.splice(idx, 1);
  writeData(data);
  res.json({ message: 'Article deleted' });
});

// ==================== USER MANAGEMENT ====================

// GET /api/admin/users - List all users
router.get('/users', (req, res) => {
  const data = readData();
  const users = (data.users || []).map(u => ({
    id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt
  }));
  res.json({ users });
});

module.exports = router;
