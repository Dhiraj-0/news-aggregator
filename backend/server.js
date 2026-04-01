require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Route imports
const authRoutes = require('./routes/auth');
const reporterRoutes = require('./routes/reporter');
const adminRoutes = require('./routes/admin');
const commentsRoutes = require('./routes/comments');

const app = express();
const PORT = process.env.PORT || 5000;
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const NEWS_API_BASE = 'https://newsapi.org/v2';

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Simple in-memory cache
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function getCacheKey(endpoint, params) {
  return `${endpoint}:${JSON.stringify(params)}`;
}

function getFromCache(key) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
  // Clean old entries
  if (cache.size > 100) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
}

// ==================== API ROUTES ====================

// GET /api/top-headlines - Fetch top headlines
app.get('/api/top-headlines', async (req, res) => {
  try {
    const {
      country = 'in',
      category = 'general',
      page = 1,
      pageSize = 12
    } = req.query;

    const params = { country, category, page, pageSize, apiKey: NEWS_API_KEY };
    const cacheKey = getCacheKey('top-headlines', { country, category, page, pageSize });

    const cachedData = getFromCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const response = await axios.get(`${NEWS_API_BASE}/top-headlines`, { params });

    const result = {
      status: response.data.status,
      totalResults: response.data.totalResults,
      articles: response.data.articles.map(formatArticle),
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(response.data.totalResults / parseInt(pageSize))
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error) {
    handleApiError(error, res);
  }
});

// GET /api/search - Search news articles
app.get('/api/search', async (req, res) => {
  try {
    const {
      q,
      page = 1,
      pageSize = 12,
      sortBy = 'publishedAt',
      language = 'en'
    } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const params = { q, page, pageSize, sortBy, language, apiKey: NEWS_API_KEY };
    const cacheKey = getCacheKey('search', { q, page, pageSize, sortBy, language });

    const cachedData = getFromCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const response = await axios.get(`${NEWS_API_BASE}/everything`, { params });

    const result = {
      status: response.data.status,
      totalResults: response.data.totalResults,
      articles: response.data.articles.map(formatArticle),
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(response.data.totalResults / parseInt(pageSize))
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error) {
    handleApiError(error, res);
  }
});


// GET /api/news - Location-based news
app.get('/api/news', async (req, res) => {
  try {
    const {
      country,
      location,
      page = 1,
      pageSize = 12,
      sortBy = 'publishedAt'
    } = req.query;

    let response;
    const cacheParams = { country, location, page, pageSize };
    const cacheKey = getCacheKey('location-news', cacheParams);

    const cachedData = getFromCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    if (country && !location) {
      // Country-level: use top-headlines
      const params = {
        country,
        page,
        pageSize,
        apiKey: NEWS_API_KEY
      };
      response = await axios.get(`${NEWS_API_BASE}/top-headlines`, { params });
    } else if (location) {
      // State/City-level: use everything with keyword search
      const params = {
        q: location,
        page,
        pageSize,
        sortBy,
        language: 'en',
        apiKey: NEWS_API_KEY
      };
      response = await axios.get(`${NEWS_API_BASE}/everything`, { params });
    } else {
      return res.status(400).json({ error: 'Either country or location parameter is required.' });
    }

    const result = {
      status: response.data.status,
      totalResults: response.data.totalResults,
      articles: response.data.articles.map(formatArticle),
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(response.data.totalResults / parseInt(pageSize))
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error) {
    handleApiError(error, res);
  }
});


// ==================== HELPERS ====================

function formatArticle(article) {
  return {
    title: article.title || 'Untitled',
    description: article.description || 'No description available.',
    content: article.content || '',
    url: article.url || '#',
    urlToImage: article.urlToImage || null,
    publishedAt: article.publishedAt || new Date().toISOString(),
    source: {
      name: article.source?.name || 'Unknown Source',
      id: article.source?.id || null
    },
    author: article.author || 'Unknown Author'
  };
}

function handleApiError(error, res) {
  console.error('API Error:', error.message);

  if (error.response) {
    const status = error.response.status;
    const message = error.response.data?.message || 'API error occurred';

    if (status === 401) {
      return res.status(401).json({ error: 'Invalid API key. Please check your NewsAPI key.' });
    }
    if (status === 429) {
      return res.status(429).json({ error: 'API rate limit exceeded. Please try again later.' });
    }
    return res.status(status).json({ error: message });
  }

  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return res.status(503).json({ error: 'Unable to reach news service. Please try again later.' });
  }

  res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
}

// ==================== AUTH & REPORTER & ADMIN ROUTES ====================
app.use('/api/auth', authRoutes);
app.use('/api/reporter', reporterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/comments', commentsRoutes);

// Page routes
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'login.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'dashboard.html'));
});


app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

// Catch-all: serve frontend for any non-API route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 News Aggregator API running on http://localhost:${PORT}`);
  console.log(`📰 API endpoints:`);
  console.log(`   GET /api/top-headlines?country=in&category=general&page=1&pageSize=12`);
  console.log(`   GET /api/search?q=keyword&page=1&pageSize=12`);
  console.log(`   GET /api/trending?page=1&pageSize=6`);
  console.log(`   GET /api/news?country=in OR /api/news?location=Mumbai`);
  console.log(`\n🌐 Frontend served at http://localhost:${PORT}\n`);
});
