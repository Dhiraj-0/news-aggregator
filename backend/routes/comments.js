const express = require('express');
const fs = require('fs');
const path = require('path');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'comments.json');

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
  catch { return { comments: [] }; }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Ensure file exists
if (!fs.existsSync(DATA_FILE)) {
  writeData({ comments: [] });
}

// GET /api/comments/:articleId - Fetch comments for an article
router.get('/:articleId', (req, res) => {
  try {
    const { articleId } = req.params;
    const data = readData();
    const comments = data.comments.filter(c => c.articleId === articleId);
    
    // Send flat array; let frontend build the threads
    res.json(comments);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// POST /api/comments - Add a comment
router.post('/', authMiddleware, (req, res) => {
  try {
    const { articleId, text, parentCommentId } = req.body;
    if (!articleId || !text || text.trim() === '') {
      return res.status(400).json({ error: 'articleId and text are required' });
    }

    const { id, name, role } = req.user;

    // Only Reporter/Admin can reply
    if (parentCommentId && role === 'user') {
      return res.status(403).json({ error: 'Only reporters and admins can reply to comments' });
    }

    const data = readData();
    const comment = {
      id: 'comment_' + Date.now(),
      userId: id,
      userName: name,
      userRole: role,
      articleId,
      text: text.trim(),
      parentCommentId: parentCommentId || null,
      createdAt: new Date().toISOString()
    };

    data.comments.push(comment);
    writeData(data);
    
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// PUT /api/comments/:id - Edit comment
router.put('/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const { id: userId, role } = req.user;

    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Text is required' });
    }

    const data = readData();
    const commentIndex = data.comments.findIndex(c => c.id === id);

    if (commentIndex === -1) return res.status(404).json({ error: 'Comment not found' });
    
    const comment = data.comments[commentIndex];
    if (comment.userId !== userId) {
      return res.status(403).json({ error: 'Only the author can edit this comment' });
    }

    comment.text = text.trim();
    comment.updatedAt = new Date().toISOString();
    writeData(data);
    
    res.json(comment);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

// DELETE /api/comments/:id - Delete comment
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId, role } = req.user;

    const data = readData();
    const commentIndex = data.comments.findIndex(c => c.id === id);

    if (commentIndex === -1) return res.status(404).json({ error: 'Comment not found' });
    
    const comment = data.comments[commentIndex];
    
    // Only author or Reporter/Admin can delete
    if (comment.userId !== userId && role === 'user') {
      return res.status(403).json({ error: 'Permission denied to delete this comment' });
    }

    // Delete comment and its replies
    data.comments = data.comments.filter(c => c.id !== id && c.parentCommentId !== id);
    
    writeData(data);
    res.json({ success: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

module.exports = router;
