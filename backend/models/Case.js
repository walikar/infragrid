const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  caseId: {
    type: String,
    required: true,
    unique: true
  },
  patientId: {
    type: String,
    required: true
  },
  patientName: {
    type: String,
    required: true
  },
  age: {
    type: Number,
    required: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  diagnosis: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'analyzing', 'pending_review', 'reviewed', 'finalized'],
    default: 'draft'
  },
  imageUrl: {
    type: String
  },
  heatmapUrl: {
    type: String
  },
  aiPredictions: {
    type: Map,
    of: Number
  },
  topPrediction: {
    condition: String,
    confidence: Number
  },
  notes: {
    type: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  finalizedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  analyzedAt: {
    type: Date
  },
  reviewedAt: {
    type: Date
  },
  finalizedAt: {
    type: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('Case', caseSchema);


