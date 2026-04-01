const express = require('express');
const fs = require('fs');
const path = require('path');
const { authMiddleware, reporterOnly } = require('../middleware/auth');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'users.json');

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
  catch { return { users: [], reporters: [], articles: [] }; }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// POST /api/reporter/upload - Upload a news article
router.post('/upload', authMiddleware, reporterOnly, (req, res) => {
  try {
    const { title, description, imageUrl, category, location } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const data = readData();
    const article = {
      id: 'art_' + Date.now(),
      title: title.trim(),
      description: description.trim(),
      urlToImage: imageUrl || null,
      category: category || 'general',
      location: location || '',
      url: '#reporter-article-' + Date.now(),
      publishedAt: new Date().toISOString(),
      source: { name: 'NewsFlow Reporter', id: 'newsflow' },
      author: req.user.name,
      reporterId: req.user.id
    };

    if (!data.articles) data.articles = [];
    data.articles.unshift(article);
    writeData(data);

    res.status(201).json({ message: 'Article published successfully', article });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to publish article' });
  }
});

// GET /api/reporter/articles - Get all reporter-uploaded articles
router.get('/articles', (req, res) => {
  try {
    const data = readData();
    const articles = data.articles || [];
    res.json({ articles, totalResults: articles.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
});

// DELETE /api/reporter/articles/:id - Delete a reporter article
router.delete('/articles/:id', authMiddleware, reporterOnly, (req, res) => {
  try {
    const data = readData();
    const idx = (data.articles || []).findIndex(a => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Article not found' });
    if (data.articles[idx].reporterId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this article' });
    }
    data.articles.splice(idx, 1);
    writeData(data);
    res.json({ message: 'Article deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete article' });
  }
});

module.exports = router;
