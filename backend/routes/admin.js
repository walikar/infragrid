const express = require('express');
const Case = require('../models/Case');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', auth, authorize('admin', 'reviewer'), async (req, res) => {
  try {
    const totalCases = await Case.countDocuments();
    const casesByStatus = await Case.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const totalUsers = await User.countDocuments();
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    // Calculate average turnaround time
    const analyzedCases = await Case.find({
      analyzedAt: { $exists: true },
      createdAt: { $exists: true }
    });

    let avgTurnaround = 0;
    if (analyzedCases.length > 0) {
      const totalTime = analyzedCases.reduce((acc, c) => {
        return acc + (c.analyzedAt - c.createdAt);
      }, 0);
      avgTurnaround = Math.round(totalTime / analyzedCases.length / 1000 / 60); // in minutes
    }

    // Recent cases
    const recentCases = await Case.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      totalCases,
      casesByStatus: casesByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalUsers,
      usersByRole: usersByRole.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      avgTurnaroundMinutes: avgTurnaround,
      recentCases
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get audit logs
router.get('/logs', auth, authorize('admin'), async (req, res) => {
  try {
    const { limit = 50, action, resourceType } = req.query;
    let query = {};

    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;

    const logs = await AuditLog.find(query)
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


