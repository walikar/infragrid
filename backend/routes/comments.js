const express = require('express');
const Comment = require('../models/Comment');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get comments for a case
router.get('/case/:caseId', auth, async (req, res) => {
  try {
    const comments = await Comment.find({ caseId: req.params.caseId })
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add comment to a case
router.post('/', auth, async (req, res) => {
  try {
    const { caseId, content, type } = req.body;

    const caseData = await Case.findById(caseId);
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const comment = new Comment({
      caseId,
      userId: req.user._id,
      content,
      type: type || 'note'
    });

    await comment.save();

    await AuditLog.create({
      userId: req.user._id,
      action: 'COMMENT_ADDED',
      resourceType: 'comment',
      resourceId: comment._id.toString(),
      details: { caseId, type }
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'name email role');

    res.status(201).json(populatedComment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


