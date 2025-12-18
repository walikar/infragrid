# Architecture Documentation

## System Architecture Overview

Alphagrid Clinical Case Workspace follows a microservices architecture with three main services:

```
                    ┌─────────────────────────┐
                    │      Web Browser        │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │   Next.js Frontend      │
                    │   (Port 3000)           │
                    │   - React Components     │
                    │   - Tailwind CSS         │
                    │   - Client-side Auth     │
                    └───────────┬─────────────┘
                                │
                                ▼
                    ┌─────────────────────────┐
                    │   Express Backend       │
                    │   (Port 5000)           │
                    │   - REST API             │
                    │   - JWT Auth             │
                    │   - File Handling        │
                    └─────┬──────────────┬────┘
                          │              │
                ┌─────────▼──┐     ┌────▼─────────┐
                │  MongoDB   │     │  AI Service  │
                │ (Port 27017)│    │ (Port 8000)  │
                │  - Cases    │    │  - FastAPI   │
                │  - Users    │    │  - PyTorch   │
                │  - Comments │    │  - Grad-CAM  │
                └────────────┘     └──────────────┘
```

## Component Details

### 1. Frontend (Next.js)

**Technology Stack:**
- Next.js 14 with App Router
- TypeScript
- Tailwind CSS
- Axios for API calls
- Recharts for data visualization

**Key Features:**
- Server-side rendering (SSR) for initial page load
- Client-side navigation for SPA experience
- Role-based UI components
- Responsive design for mobile/desktop

**Directory Structure:**
```
frontend/
├── app/
│   ├── login/          # Login page
│   ├── clinician/      # Clinician dashboard & workflows
│   ├── reviewer/       # Reviewer dashboard & workflows
│   ├── admin/          # Admin dashboard
│   ├── layout.tsx      # Root layout
│   └── globals.css     # Global styles
├── components/
│   └── Navbar.tsx      # Shared navigation
└── utils/
    └── api.ts          # API client with interceptors
```

**Data Flow:**
1. User interacts with UI
2. API client sends HTTP requests with JWT token
3. Response updates React state
4. UI re-renders with new data

### 2. Backend (Express/Node.js)

**Technology Stack:**
- Express.js
- MongoDB with Mongoose ODM
- JWT for authentication
- Multer for file uploads
- Axios for AI service communication

**Key Features:**
- RESTful API design
- Role-based access control (RBAC)
- Audit logging for all critical actions
- File upload handling
- Middleware for auth and validation

**Directory Structure:**
```
backend/
├── models/
│   ├── User.js         # User schema & methods
│   ├── Case.js         # Case schema
│   ├── Comment.js      # Comment schema
│   └── AuditLog.js     # Audit log schema
├── routes/
│   ├── auth.js         # Authentication endpoints
│   ├── cases.js        # Case management endpoints
│   ├── comments.js     # Comment endpoints
│   └── admin.js        # Admin endpoints
├── middleware/
│   └── auth.js         # JWT verification & authorization
├── uploads/            # Uploaded files directory
└── server.js           # Express app setup
```

**API Design Principles:**
- RESTful endpoints
- Consistent error handling
- Request validation
- Response pagination (where applicable)
- Audit trail for sensitive operations

### 3. AI Service (FastAPI/Python)

**Technology Stack:**
- FastAPI
- TorchXRayVision
- PyTorch
- Grad-CAM
- OpenCV for image processing

**Key Features:**
- Medical imaging model inference
- Grad-CAM visualization
- Async request handling
- Model caching for performance

**Workflow:**
1. Receive image from backend
2. Preprocess (grayscale, resize to 224x224)
3. Run DenseNet-121 inference
4. Generate Grad-CAM heatmap
5. Save heatmap to shared volume
6. Return predictions and heatmap path

**Model Details:**
- **Model**: DenseNet-121 (pretrained on CheXpert, PadChest, NIH, etc.)
- **Input**: 224x224 grayscale image
- **Output**: 18 pathology predictions (0-1 confidence scores)
- **Visualization**: Grad-CAM on last convolutional layer

**Supported Pathologies:**
- Atelectasis
- Cardiomegaly
- Consolidation
- Edema
- Effusion
- Emphysema
- Fibrosis
- Hernia
- Infiltration
- Mass
- Nodule
- Pleural Thickening
- Pneumonia
- Pneumothorax
- And more...

### 4. Database (MongoDB)

**Collections:**

**Users Collection:**
```javascript
{
  _id: ObjectId,
  email: String,
  password: String (hashed),
  name: String,
  role: "clinician" | "reviewer" | "admin",
  createdAt: Date
}
```

**Cases Collection:**
```javascript
{
  _id: ObjectId,
  caseId: String (unique),
  patientId: String,
  patientName: String,
  age: Number,
  gender: "male" | "female" | "other",
  diagnosis: String,
  status: "draft" | "analyzing" | "pending_review" | "reviewed" | "finalized",
  imageUrl: String,
  heatmapUrl: String,
  aiPredictions: Map<String, Number>,
  topPrediction: {
    condition: String,
    confidence: Number
  },
  notes: String,
  createdBy: ObjectId (ref: User),
  reviewedBy: ObjectId (ref: User),
  finalizedBy: ObjectId (ref: User),
  createdAt: Date,
  analyzedAt: Date,
  reviewedAt: Date,
  finalizedAt: Date
}
```

**Comments Collection:**
```javascript
{
  _id: ObjectId,
  caseId: ObjectId (ref: Case),
  userId: ObjectId (ref: User),
  content: String,
  type: "note" | "review" | "system",
  createdAt: Date
}
```

**AuditLogs Collection:**
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  action: String,
  resourceType: String,
  resourceId: String,
  details: Mixed,
  timestamp: Date
}
```

## Data Flow Diagrams

### Case Creation Flow

```
User → Frontend → Backend → MongoDB
                     ↓
                File Storage
```

1. User fills case form and uploads image
2. Frontend sends multipart/form-data POST request
3. Backend validates data
4. Multer saves image to uploads/
5. Case document created in MongoDB
6. Response sent back with case details

### AI Analysis Flow

```
Frontend → Backend → AI Service → File System
    ↑                    ↓
    ←────────────────────┘
         MongoDB
```

1. User clicks "Run AI Analysis"
2. Frontend sends POST to `/api/cases/:id/analyze`
3. Backend updates case status to "analyzing"
4. Backend sends image to AI service
5. AI service processes image and generates heatmap
6. Heatmap saved to shared volume
7. AI service returns predictions
8. Backend updates case with results
9. Frontend displays results and heatmap

### Review Workflow

```
Reviewer → Frontend → Backend → MongoDB
                         ↓
                    Audit Log
```

1. Reviewer filters and views cases
2. Reviews AI predictions and clinical data
3. Adds review comments
4. Approves or finalizes case
5. Backend updates case status
6. Audit log entry created
7. Notifications sent (future feature)

## Security Architecture

### Authentication Flow

```
1. User Login
   ↓
2. Backend validates credentials
   ↓
3. JWT token generated (7 day expiry)
   ↓
4. Token sent to frontend
   ↓
5. Token stored in localStorage
   ↓
6. Token sent in Authorization header for each request
   ↓
7. Backend verifies token on protected routes
```

### Authorization Levels

**Clinician:**
- Create cases
- Upload images
- Run AI analysis
- Add notes
- View own cases

**Reviewer:**
- View all cases
- Filter and search cases
- Add review comments
- Approve/finalize cases
- View AI results

**Admin:**
- All reviewer permissions
- View dashboard statistics
- Access audit logs
- View system analytics
- User management (future)

### Security Measures

1. **Password Security:**
   - Bcrypt hashing with 10 salt rounds
   - No plaintext password storage

2. **JWT Security:**
   - Secret key stored in environment variables
   - 7-day expiration
   - Token verification on each request

3. **Input Validation:**
   - Express-validator for all inputs
   - File type validation for uploads
   - File size limits (10MB)

4. **CORS Protection:**
   - Configured allowed origins
   - Credentials support

5. **Audit Logging:**
   - All critical actions logged
   - User attribution
   - Timestamp tracking

## Scalability Considerations

### Horizontal Scaling

**Frontend:**
- Stateless Next.js servers
- Can be replicated behind load balancer
- CDN for static assets

**Backend:**
- Stateless Express servers
- Multiple instances behind load balancer
- Shared file storage (S3 or similar)

**AI Service:**
- Multiple FastAPI instances
- GPU acceleration for faster inference
- Request queue for load management

### Database Scaling

**MongoDB:**
- Replica sets for high availability
- Sharding for large datasets
- Indexes on frequently queried fields

### Performance Optimizations

1. **Caching:**
   - Redis for session data
   - CDN for images and static files
   - Model caching in AI service

2. **Database Optimization:**
   - Indexes on: email, caseId, status, createdAt
   - Pagination for large result sets
   - Aggregation pipelines for stats

3. **File Storage:**
   - S3 or object storage for production
   - Lazy loading for images
   - Image optimization/compression

4. **API Optimization:**
   - Compression middleware
   - Response caching
   - Database connection pooling

## Deployment Architecture

### Docker Compose Setup

```yaml
services:
  mongo:        # Database
  backend:      # Express API
  ai-service:   # Python AI
  frontend:     # Next.js
  
networks:
  alphagrid-network  # Internal network

volumes:
  mongo-data         # Persistent DB storage
  uploads            # Shared file storage
```

### Production Deployment

**Recommended Stack:**
- **Container Orchestration**: Kubernetes or Docker Swarm
- **Load Balancer**: nginx or AWS ALB
- **Database**: MongoDB Atlas (managed)
- **File Storage**: AWS S3 or GCS
- **CDN**: CloudFlare or AWS CloudFront
- **Monitoring**: Prometheus + Grafana
- **Logging**: ELK Stack or CloudWatch

## Monitoring & Observability

### Key Metrics

**Application Metrics:**
- Request rate (requests/second)
- Response time (p50, p95, p99)
- Error rate (%)
- Active users

**Business Metrics:**
- Cases created per day
- AI analysis completion rate
- Average turnaround time
- User engagement

**Infrastructure Metrics:**
- CPU/Memory usage
- Disk I/O
- Network throughput
- Container health

### Health Checks

- `/health` endpoint on all services
- Database connection check
- AI model loading status
- File system accessibility

## Future Enhancements

### Phase 1 (Q1)
- WebSocket for real-time updates
- Redis caching layer
- PDF report generation
- Email notifications

### Phase 2 (Q2)
- DICOM support
- Multi-file upload
- Advanced analytics dashboard
- Role management UI

### Phase 3 (Q3)
- PACS integration
- 3D visualization
- ML model versioning
- Federation support

### Phase 4 (Q4)
- Genomic data integration
- Treatment recommendations
- Clinical trial matching
- Multi-tenant architecture

---

**Last Updated**: October 2024

