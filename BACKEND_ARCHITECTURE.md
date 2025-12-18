# 🏗️ Alphagrid Backend Architecture

## 📋 **Overview**

The Alphagrid backend is a **Node.js/Express.js** REST API server that provides authentication, case management, AI integration, and administrative functionality for the Clinical Case Workspace. It follows a **layered architecture** with clear separation of concerns.

---

## 🏛️ **System Architecture**

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │   Frontend  │  │   Mobile    │  │   Admin     │           │
│  │  (Next.js)  │  │    App      │  │   Panel     │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ HTTP/HTTPS
                                │ REST API
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                Express.js Server                        │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │   │
│  │  │   CORS      │  │   Morgan     │  │   Static    │    │   │
│  │  │ Middleware  │  │  Logging     │  │   Files     │    │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘    │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       BUSINESS LAYER                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │    Auth     │  │    Cases     │  │   Comments  │           │
│  │   Routes    │  │   Routes     │  │   Routes    │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │    Admin    │  │   Auth      │  │   File      │           │
│  │   Routes    │  │ Middleware  │  │  Upload     │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │    User     │  │    Case      │  │   Comment   │           │
│  │   Model     │  │   Model     │  │   Model     │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │  AuditLog   │  │  MongoDB    │  │   File      │           │
│  │   Model     │  │  Database   │  │  Storage    │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐           │
│  │    AI       │  │   Email     │  │   Cloud     │           │
│  │  Service    │  │  Service    │  │  Storage    │           │
│  │ (FastAPI)   │  │ (Future)    │  │ (Future)    │           │
│  └─────────────┘  └─────────────┘  └─────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 **Core Components**

### **1. Express.js Server (`server.js`)**
```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
```

**Features:**
- **Port**: 4000 (configurable via `PORT` env var)
- **CORS**: Enabled for cross-origin requests
- **Logging**: Morgan for HTTP request logging
- **Static Files**: Serves uploaded images from `/uploads`
- **Error Handling**: Global error middleware

### **2. Database Connection**
```javascript
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/alphagrid')
```

**Configuration:**
- **Database**: MongoDB
- **Connection String**: `mongodb://localhost:27017/alphagrid`
- **Environment**: Configurable via `MONGODB_URI`

---

## 🛣️ **API Routes Structure**

### **Authentication Routes (`/api/auth`)**
```javascript
POST /api/auth/register    // User registration
POST /api/auth/login      // User login
```

**Features:**
- **JWT Tokens**: 7-day expiration
- **Password Hashing**: bcrypt with salt rounds 10
- **Input Validation**: express-validator
- **Audit Logging**: All auth events tracked

### **Case Management Routes (`/api/cases`)**
```javascript
GET    /api/cases           // List all cases (with filters)
GET    /api/cases/:id       // Get single case
POST   /api/cases           // Create new case
POST   /api/cases/:id/upload // Upload image to case
POST   /api/cases/:id/analyze // Trigger AI analysis
PATCH  /api/cases/:id       // Update case
```

**Features:**
- **File Upload**: Multer for image handling
- **AI Integration**: Calls external AI service
- **Status Workflow**: draft → analyzing → pending_review → reviewed → finalized
- **Search & Filtering**: By status, date range, patient info

### **Comment Routes (`/api/comments`)**
```javascript
GET    /api/comments/case/:caseId  // Get case comments
POST   /api/comments               // Add comment
PATCH  /api/comments/:id           // Update comment
DELETE /api/comments/:id           // Delete comment
```

### **Admin Routes (`/api/admin`)**
```javascript
GET /api/admin/dashboard    // Admin dashboard stats
GET /api/admin/users        // User management
GET /api/admin/audit-logs   // System audit logs
```

---

## 🗄️ **Data Models**

### **User Model**
```javascript
{
  email: String (unique, required),
  password: String (hashed, required),
  name: String (required),
  role: String (enum: ['clinician', 'reviewer', 'admin']),
  createdAt: Date
}
```

**Features:**
- **Password Hashing**: Pre-save middleware with bcrypt
- **Role-Based Access**: Three distinct user roles
- **Email Validation**: Unique constraint

### **Case Model**
```javascript
{
  caseId: String (unique, required),
  patientId: String (required),
  patientName: String (required),
  age: Number (required),
  gender: String (enum: ['male', 'female', 'other']),
  diagnosis: String (required),
  status: String (enum: ['draft', 'analyzing', 'pending_review', 'reviewed', 'finalized']),
  imageUrl: String,
  heatmapUrl: String,
  aiPredictions: Map<String, Number>,
  topPrediction: {
    condition: String,
    confidence: Number
  },
  notes: String,
  createdBy: ObjectId (ref: 'User'),
  reviewedBy: ObjectId (ref: 'User'),
  finalizedBy: ObjectId (ref: 'User'),
  createdAt: Date,
  analyzedAt: Date,
  reviewedAt: Date,
  finalizedAt: Date
}
```

**Features:**
- **Workflow Tracking**: Status progression with timestamps
- **AI Integration**: Stores predictions and heatmaps
- **User References**: Tracks who created/reviewed/finalized
- **Audit Trail**: Complete case lifecycle tracking

### **Comment Model**
```javascript
{
  caseId: ObjectId (ref: 'Case'),
  userId: ObjectId (ref: 'User'),
  content: String (required),
  createdAt: Date,
  updatedAt: Date
}
```

### **AuditLog Model**
```javascript
{
  userId: ObjectId (ref: 'User'),
  action: String (required),
  resourceType: String (required),
  resourceId: String (required),
  details: Object,
  timestamp: Date
}
```

**Tracked Actions:**
- `USER_REGISTERED`, `USER_LOGIN`
- `CASE_CREATED`, `CASE_UPDATED`, `IMAGE_UPLOADED`
- `AI_ANALYSIS_COMPLETED`, `COMMENT_ADDED`

---

## 🔐 **Authentication & Authorization**

### **JWT Implementation**
```javascript
const token = jwt.sign(
  { userId: user._id },
  process.env.JWT_SECRET || 'secret-key',
  { expiresIn: '7d' }
);
```

**Features:**
- **Token Expiration**: 7 days
- **Secret Key**: Configurable via `JWT_SECRET`
- **User Context**: Attached to request object

### **Middleware Chain**
```javascript
// Authentication middleware
const auth = async (req, res, next) => {
  // Verify JWT token
  // Attach user to request
}

// Authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    // Check user role against allowed roles
  }
}
```

**Usage:**
```javascript
router.get('/admin', auth, authorize('admin'), (req, res) => {
  // Only admins can access
});
```

---

## 📁 **File Upload System**

### **Multer Configuration**
```javascript
const storage = multer.diskStorage({
  destination: 'uploads',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
```

**Features:**
- **File Validation**: Only image files allowed
- **Unique Naming**: Timestamp + original filename
- **Directory Management**: Auto-creates uploads folder
- **Static Serving**: Files served via Express static middleware

---

## 🤖 **AI Service Integration**

### **AI Analysis Flow**
```javascript
// 1. Update case status to 'analyzing'
caseData.status = 'analyzing';
await caseData.save();

// 2. Call AI service
const response = await axios.post(`${aiServiceUrl}/analyze`, form, {
  headers: form.getHeaders(),
  timeout: 60000
});

// 3. Process AI response
const { predictions, heatmap_filename, top_prediction } = response.data;
caseData.aiPredictions = predictions;
caseData.heatmapUrl = `/uploads/${heatmap_filename}`;
caseData.topPrediction = top_prediction;
caseData.status = 'pending_review';
```

**Features:**
- **Async Processing**: Non-blocking AI calls
- **Error Handling**: Rollback on AI service failure
- **File Transfer**: FormData for image upload to AI service
- **Timeout**: 60-second timeout for AI processing

---

## 🔍 **Search & Filtering**

### **Case Filtering**
```javascript
const { status, startDate, endDate, search } = req.query;
let query = {};

if (status) query.status = status;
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
```

**Supported Filters:**
- **Status**: Filter by case status
- **Date Range**: Filter by creation date
- **Search**: Text search across case ID, patient name, patient ID

---

## 📊 **Error Handling**

### **Global Error Middleware**
```javascript
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});
```

**Error Types:**
- **Validation Errors**: 400 Bad Request
- **Authentication Errors**: 401 Unauthorized
- **Authorization Errors**: 403 Forbidden
- **Not Found Errors**: 404 Not Found
- **Server Errors**: 500 Internal Server Error

---

## 🔧 **Environment Configuration**

### **Required Environment Variables**
```bash
PORT=4000                                    # Server port
MONGODB_URI=mongodb://localhost:27017/alphagrid  # Database connection
JWT_SECRET=alphagrid-super-secret-jwt-key-2024   # JWT signing secret
AI_SERVICE_URL=http://127.0.0.1:8000        # AI service endpoint
NODE_ENV=development                        # Environment mode
```

---

## 📈 **Performance Considerations**

### **Database Optimization**
- **Indexes**: On frequently queried fields (email, caseId, status)
- **Population**: Selective field population to reduce data transfer
- **Pagination**: Implemented for large result sets

### **File Handling**
- **Streaming**: File uploads handled via streams
- **Validation**: Client and server-side file validation
- **Cleanup**: Automatic cleanup of temporary files

### **Caching Strategy**
- **JWT Tokens**: Client-side storage
- **Static Files**: Express static middleware caching
- **Database**: MongoDB query optimization

---

## 🚀 **Deployment Architecture**

### **Development Setup**
```bash
npm install          # Install dependencies
npm run seed         # Seed database with demo data
npm start            # Start server
```

### **Production Considerations**
- **Process Manager**: PM2 for process management
- **Load Balancer**: Nginx for reverse proxy
- **Database**: MongoDB replica set
- **File Storage**: AWS S3 or similar cloud storage
- **Monitoring**: Application performance monitoring
- **Logging**: Structured logging with Winston

---

## 🔒 **Security Features**

### **Authentication Security**
- **Password Hashing**: bcrypt with salt rounds
- **JWT Security**: Secure secret keys
- **Token Expiration**: Automatic token expiry

### **Input Validation**
- **express-validator**: Server-side validation
- **File Upload Security**: MIME type validation
- **SQL Injection Prevention**: Mongoose ODM protection

### **CORS Configuration**
```javascript
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
```

---

## 📋 **API Documentation**

### **Authentication Endpoints**
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | User login | No |

### **Case Management Endpoints**
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/cases` | List cases with filters | Yes |
| GET | `/api/cases/:id` | Get single case | Yes |
| POST | `/api/cases` | Create new case | Yes |
| POST | `/api/cases/:id/upload` | Upload case image | Yes |
| POST | `/api/cases/:id/analyze` | Trigger AI analysis | Yes |
| PATCH | `/api/cases/:id` | Update case | Yes |

### **Comment Endpoints**
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/comments/case/:caseId` | Get case comments | Yes |
| POST | `/api/comments` | Add comment | Yes |
| PATCH | `/api/comments/:id` | Update comment | Yes |
| DELETE | `/api/comments/:id` | Delete comment | Yes |

### **Admin Endpoints**
| Method | Endpoint | Description | Auth Required | Role Required |
|--------|----------|-------------|---------------|---------------|
| GET | `/api/admin/dashboard` | Dashboard statistics | Yes | Admin |
| GET | `/api/admin/users` | User management | Yes | Admin |
| GET | `/api/admin/audit-logs` | System audit logs | Yes | Admin |

---

## 🔄 **Data Flow Examples**

### **Case Creation Flow**
```
1. Client → POST /api/cases (with form data)
2. Auth middleware → Verify JWT token
3. Validation → Check required fields
4. File upload → Multer processes image
5. Database → Create case record
6. Audit log → Record case creation
7. Response → Return created case
```

### **AI Analysis Flow**
```
1. Client → POST /api/cases/:id/analyze
2. Auth middleware → Verify JWT token
3. Case lookup → Find case by ID
4. Status update → Set to 'analyzing'
5. AI service call → Send image to AI service
6. Response processing → Update case with results
7. Status update → Set to 'pending_review'
8. Audit log → Record analysis completion
9. Response → Return updated case
```

---

This backend architecture provides a robust, scalable foundation for the Alphagrid Clinical Case Workspace, with clear separation of concerns, comprehensive error handling, and seamless AI integration! 🎯🚀
