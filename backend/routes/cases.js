const express = require('express');
const multer = require('multer');
const axios = require('axios');
const { body, validationResult } = require('express-validator');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');
const { auth } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get all cases with filters
router.get('/', auth, async (req, res) => {
  try {
    const { status, startDate, endDate, search } = req.query;
    let query = {};

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { caseId: { $regex: search, $options: 'i' } },
        { patientName: { $regex: search, $options: 'i' } },
        { patientId: { $regex: search, $options: 'i' } }
      ];
    }

    const cases = await Case.find(query)
      .populate('createdBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(cases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single case
router.get('/:id', auth, async (req, res) => {
  try {
    const caseData = await Case.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('reviewedBy', 'name email')
      .populate('finalizedBy', 'name email');

    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    res.json(caseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new case
router.post('/', [auth, upload.single('image')], async (req, res) => {
  try {
    const { caseId, patientId, patientName, age, gender, diagnosis, notes } = req.body;

    const existingCase = await Case.findOne({ caseId });
    if (existingCase) {
      return res.status(400).json({ error: 'Case ID already exists' });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const newCase = new Case({
      caseId,
      patientId,
      patientName,
      age: parseInt(age),
      gender,
      diagnosis,
      notes,
      imageUrl,
      createdBy: req.user._id,
      status: imageUrl ? 'draft' : 'draft'
    });

    await newCase.save();

    await AuditLog.create({
      userId: req.user._id,
      action: 'CASE_CREATED',
      resourceType: 'case',
      resourceId: newCase._id.toString(),
      details: { caseId: newCase.caseId }
    });

    const populatedCase = await Case.findById(newCase._id)
      .populate('createdBy', 'name email');

    res.status(201).json(populatedCase);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload/update image for existing case
router.post('/:id/upload', [auth, upload.single('image')], async (req, res) => {
  try {
    const caseData = await Case.findById(req.params.id);
    
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    caseData.imageUrl = `/uploads/${req.file.filename}`;
    await caseData.save();

    await AuditLog.create({
      userId: req.user._id,
      action: 'IMAGE_UPLOADED',
      resourceType: 'case',
      resourceId: caseData._id.toString()
    });

    res.json(caseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Trigger AI analysis
router.post('/:id/analyze', auth, async (req, res) => {
  try {
    const caseData = await Case.findById(req.params.id);
    
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    if (!caseData.imageUrl) {
      return res.status(400).json({ error: 'No image uploaded for this case' });
    }

    caseData.status = 'analyzing';
    await caseData.save();

    // Call AI service
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const imagePath = path.join(__dirname, '..', caseData.imageUrl);

    try {
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', fs.createReadStream(imagePath));

      const response = await axios.post(`${aiServiceUrl}/analyze`, form, {
        headers: form.getHeaders(),
        timeout: 60000
      });

      const { predictions, heatmap_filename, top_prediction } = response.data;

      caseData.aiPredictions = predictions;
      caseData.heatmapUrl = `/uploads/${heatmap_filename}`;
      caseData.topPrediction = top_prediction;
      caseData.status = 'pending_review';
      caseData.analyzedAt = new Date();
      
      await caseData.save();

      await AuditLog.create({
        userId: req.user._id,
        action: 'AI_ANALYSIS_COMPLETED',
        resourceType: 'case',
        resourceId: caseData._id.toString(),
        details: { topPrediction: top_prediction }
      });

      res.json(caseData);
    } catch (aiError) {
      caseData.status = 'draft';
      await caseData.save();
      
      throw new Error(`AI analysis failed: ${aiError.message}`);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update case
router.patch('/:id', auth, async (req, res) => {
  try {
    const updates = req.body;
    const allowedUpdates = ['notes', 'status'];
    const isValidUpdate = Object.keys(updates).every(key => allowedUpdates.includes(key));

    if (!isValidUpdate) {
      return res.status(400).json({ error: 'Invalid updates' });
    }

    const caseData = await Case.findById(req.params.id);
    
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    Object.keys(updates).forEach(key => {
      caseData[key] = updates[key];
    });

    if (updates.status === 'reviewed') {
      caseData.reviewedBy = req.user._id;
      caseData.reviewedAt = new Date();
    }

    if (updates.status === 'finalized') {
      caseData.finalizedBy = req.user._id;
      caseData.finalizedAt = new Date();
    }

    await caseData.save();

    await AuditLog.create({
      userId: req.user._id,
      action: 'CASE_UPDATED',
      resourceType: 'case',
      resourceId: caseData._id.toString(),
      details: updates
    });

    res.json(caseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


