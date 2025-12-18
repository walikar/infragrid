# 🔐 Role-Based Access Control (RBAC) Guide

## 📋 **Overview**

Alphagrid implements a comprehensive **Role-Based Access Control (RBAC)** system that manages user permissions based on their assigned roles. The system has three distinct roles with different access levels and capabilities.

---

## 🎭 **User Roles**

### **1. Clinician**
- **Primary Role**: Create and manage patient cases
- **Access Level**: Limited
- **Typical Users**: Doctors, nurses, clinical staff

### **2. Reviewer**
- **Primary Role**: Review and annotate cases
- **Access Level**: Moderate
- **Typical Users**: Senior clinicians, radiologists, specialists

### **3. Admin**
- **Primary Role**: System administration and oversight
- **Access Level**: Full
- **Typical Users**: System administrators, managers

---

## 🏗️ **RBAC Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT REQUEST                         │
│                   (with JWT Token)                          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  AUTH MIDDLEWARE                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  1. Extract JWT token from Authorization header      │  │
│  │  2. Verify token signature and expiration           │  │
│  │  3. Decode userId from token payload                │  │
│  │  4. Fetch user from database                        │  │
│  │  5. Attach user object to request (req.user)        │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              AUTHORIZATION MIDDLEWARE                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  1. Check if user.role matches allowed roles        │  │
│  │  2. Grant or deny access based on role              │  │
│  │  3. Return 403 Forbidden if unauthorized            │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   ROUTE HANDLER                             │
│            (Process authorized request)                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 💻 **Implementation Details**

### **1. User Model with Roles**

```javascript
// backend/models/User.js

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['clinician', 'reviewer', 'admin'],  // ✅ Only these 3 roles allowed
    default: 'clinician'                        // ✅ Default role for new users
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);  // ✅ Secure password hashing
  next();
});

// Compare password method for login
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
```

**Key Features:**
- ✅ **Role Validation**: Only 3 roles allowed (enum constraint)
- ✅ **Default Role**: New users default to 'clinician'
- ✅ **Password Security**: bcrypt hashing with salt rounds
- ✅ **Password Comparison**: Secure password verification

---

### **2. Authentication Middleware**

```javascript
// backend/middleware/auth.js

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication Middleware
 * Verifies JWT token and attaches user to request
 */
const auth = async (req, res, next) => {
  try {
    // 1. Extract token from Authorization header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      throw new Error('No token provided');
    }

    // 2. Verify token signature and decode payload
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret-key');
    
    // 3. Fetch user from database
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new Error('User not found');
    }

    // 4. Attach user and token to request object
    req.user = user;      // ✅ Full user object with role
    req.token = token;    // ✅ Original token
    
    next();  // ✅ Proceed to next middleware/handler
    
  } catch (error) {
    res.status(401).json({ error: 'Please authenticate' });
  }
};

module.exports = { auth };
```

**Flow:**
1. **Extract Token**: Get JWT from `Authorization: Bearer <token>` header
2. **Verify Token**: Check signature and expiration
3. **Fetch User**: Get user data from database
4. **Attach to Request**: Make user available to route handlers
5. **Error Handling**: Return 401 if authentication fails

---

### **3. Authorization Middleware**

```javascript
// backend/middleware/auth.js

/**
 * Authorization Middleware Factory
 * Creates middleware that checks user role against allowed roles
 * 
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'reviewer')
 * @returns {Function} Middleware function
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    // Check if user's role is in the allowed roles list
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Access denied',
        required: roles,
        current: req.user.role
      });
    }
    
    next();  // ✅ User has required role, proceed
  };
};

module.exports = { auth, authorize };
```

**Key Features:**
- ✅ **Flexible Role Checking**: Accepts multiple allowed roles
- ✅ **Informative Errors**: Returns required vs current role
- ✅ **Middleware Chaining**: Works with other middleware
- ✅ **Clean API**: Simple, readable syntax

---

### **4. Usage Examples**

#### **Example 1: Admin-Only Endpoint**

```javascript
// backend/routes/admin.js

const { auth, authorize } = require('../middleware/auth');

// Only admins can access audit logs
router.get('/logs', auth, authorize('admin'), async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(50);

    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Request Flow:**
1. ✅ **auth**: Verifies user is logged in
2. ✅ **authorize('admin')**: Checks if `req.user.role === 'admin'`
3. ✅ **Handler**: Executes if both checks pass
4. ❌ **403 Forbidden**: If user is not admin

---

#### **Example 2: Multi-Role Endpoint**

```javascript
// backend/routes/admin.js

// Both admins and reviewers can access statistics
router.get('/stats', auth, authorize('admin', 'reviewer'), async (req, res) => {
  try {
    const totalCases = await Case.countDocuments();
    const casesByStatus = await Case.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    res.json({
      totalCases,
      casesByStatus
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Access Control:**
- ✅ **Admin**: Full access
- ✅ **Reviewer**: Full access
- ❌ **Clinician**: 403 Forbidden

---

#### **Example 3: Any Authenticated User**

```javascript
// backend/routes/cases.js

// All authenticated users can view cases
router.get('/', auth, async (req, res) => {
  try {
    const cases = await Case.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(cases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Access Control:**
- ✅ **Admin**: Can view all cases
- ✅ **Reviewer**: Can view all cases
- ✅ **Clinician**: Can view all cases
- ❌ **Unauthenticated**: 401 Unauthorized

---

#### **Example 4: No Authentication Required**

```javascript
// backend/routes/auth.js

// Anyone can register or login (no auth middleware)
router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role  // ✅ Role included in response
      },
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

## 📊 **Role Permissions Matrix**

| Feature | Clinician | Reviewer | Admin |
|---------|-----------|----------|-------|
| **Authentication** |
| Register/Login | ✅ | ✅ | ✅ |
| **Case Management** |
| View all cases | ✅ | ✅ | ✅ |
| Create new case | ✅ | ✅ | ✅ |
| Upload images | ✅ | ✅ | ✅ |
| Trigger AI analysis | ✅ | ✅ | ✅ |
| Update case notes | ✅ | ✅ | ✅ |
| Review cases | ❌ | ✅ | ✅ |
| Finalize cases | ❌ | ✅ | ✅ |
| **Comments** |
| View comments | ✅ | ✅ | ✅ |
| Add comments | ✅ | ✅ | ✅ |
| Edit own comments | ✅ | ✅ | ✅ |
| Delete any comment | ❌ | ❌ | ✅ |
| **Admin Functions** |
| View dashboard stats | ❌ | ✅ | ✅ |
| View audit logs | ❌ | ❌ | ✅ |
| User management | ❌ | ❌ | ✅ |
| System configuration | ❌ | ❌ | ✅ |

---

## 🔄 **Complete Request Flow Example**

### **Scenario: Reviewer accessing audit logs**

```javascript
// 1. CLIENT REQUEST
GET /api/admin/logs
Headers: {
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
}

// 2. AUTH MIDDLEWARE
const token = req.header('Authorization')?.replace('Bearer ', '');
// token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

const decoded = jwt.verify(token, JWT_SECRET);
// decoded = { userId: "60f1f5924d12705030660ff56", iat: 1760687550, exp: 1761292350 }

const user = await User.findById(decoded.userId);
// user = { _id: "60f1f...", email: "reviewer@...", role: "reviewer", ... }

req.user = user;  // ✅ User attached to request

// 3. AUTHORIZE MIDDLEWARE
authorize('admin')  // Only 'admin' allowed

if (!['admin'].includes(req.user.role)) {  // req.user.role = "reviewer"
  return res.status(403).json({ error: 'Access denied' });  // ❌ DENIED!
}

// 4. RESPONSE
{
  error: "Access denied",
  required: ["admin"],
  current: "reviewer"
}
```

### **Scenario: Admin accessing audit logs**

```javascript
// Same flow, but...

// 3. AUTHORIZE MIDDLEWARE
authorize('admin')

if (!['admin'].includes(req.user.role)) {  // req.user.role = "admin"
  // This condition is FALSE, so we DON'T return 403
}

next();  // ✅ PROCEED to handler

// 4. ROUTE HANDLER EXECUTES
const logs = await AuditLog.find().limit(50);
res.json(logs);  // ✅ SUCCESS!
```

---

## 🔐 **JWT Token Structure**

### **Token Generation**

```javascript
// During login/registration
const token = jwt.sign(
  { userId: user._id },              // Payload
  process.env.JWT_SECRET,            // Secret key
  { expiresIn: '7d' }                // Expiration
);
```

### **Token Format**

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2MGYxZjU5MjRkMTI3MDUwMzA2MGZmNTYiLCJpYXQiOjE3NjA2ODc1NTAsImV4cCI6MTc2MTI5MjM1MH0.0hUB9Le65GUS7WqK1MBgI_GmhkOEbgzQdAxKH-CUxrE

Parts:
1. Header (algorithm & type)
2. Payload (userId, issued at, expiration)
3. Signature (verification)
```

### **Token Payload**

```json
{
  "userId": "60f1f5924d12705030660ff56",
  "iat": 1760687550,    // Issued at (Unix timestamp)
  "exp": 1761292350     // Expires at (Unix timestamp - 7 days later)
}
```

**Note:** Role is NOT stored in token. It's fetched from database during authentication. This allows real-time role updates without token regeneration.

---

## 👥 **Demo Users**

```javascript
// Created by running: npm run seed

const demoUsers = [
  {
    email: 'clinician@alphagrid.com',
    password: 'password123',
    name: 'Dr. Sarah Johnson',
    role: 'clinician'
  },
  {
    email: 'reviewer@alphagrid.com',
    password: 'password123',
    name: 'Dr. Michael Chen',
    role: 'reviewer'
  },
  {
    email: 'admin@alphagrid.com',
    password: 'password123',
    name: 'Admin User',
    role: 'admin'
  }
];
```

---

## 🛡️ **Security Best Practices**

### **1. Password Security**
```javascript
// ✅ GOOD: Hashed with bcrypt
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ❌ BAD: Plain text passwords
user.password = 'password123';  // NEVER DO THIS
```

### **2. Token Storage**
```javascript
// ✅ GOOD: HTTP-only cookies or secure storage
localStorage.setItem('token', token);  // OK for development
// Production: Use HTTP-only cookies

// ❌ BAD: Exposed in URL or visible storage
url = '/api/cases?token=' + token;  // NEVER DO THIS
```

### **3. Role Verification**
```javascript
// ✅ GOOD: Server-side role checking
router.get('/admin', auth, authorize('admin'), handler);

// ❌ BAD: Client-side only role checking
if (user.role === 'admin') {
  fetchAdminData();  // Client can bypass this!
}
```

### **4. Token Expiration**
```javascript
// ✅ GOOD: Short expiration times
{ expiresIn: '7d' }  // Or '1h', '24h', etc.

// ❌ BAD: No expiration
{ expiresIn: '999y' }  // Token lives forever
```

---

## 🔍 **Testing RBAC**

### **Test 1: Clinician tries to access admin logs**

```bash
# Login as clinician
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"clinician@alphagrid.com","password":"password123"}'

# Response: { "token": "eyJhbG...", "user": {...} }

# Try to access admin logs
curl http://localhost:4000/api/admin/logs \
  -H "Authorization: Bearer eyJhbG..."

# Expected: 403 Forbidden
{
  "error": "Access denied",
  "required": ["admin"],
  "current": "clinician"
}
```

### **Test 2: Admin accesses audit logs**

```bash
# Login as admin
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@alphagrid.com","password":"password123"}'

# Try to access admin logs
curl http://localhost:4000/api/admin/logs \
  -H "Authorization: Bearer <admin-token>"

# Expected: 200 OK with logs data
[
  {
    "_id": "...",
    "action": "USER_LOGIN",
    "userId": {...},
    "timestamp": "2024-10-19T..."
  }
]
```

---

## 🎯 **Summary**

The RBAC system provides:

1. ✅ **Three-Tier Role System**: Clinician, Reviewer, Admin
2. ✅ **JWT Authentication**: Secure token-based auth
3. ✅ **Middleware-Based Authorization**: Clean, reusable code
4. ✅ **Flexible Permission Model**: Easy to extend
5. ✅ **Secure Password Handling**: bcrypt hashing
6. ✅ **Real-Time Role Updates**: Roles fetched from database
7. ✅ **Audit Logging**: Complete activity tracking
8. ✅ **Clear Error Messages**: Helpful 401/403 responses

This architecture makes it easy to add new roles, modify permissions, and maintain security across the entire application! 🚀🔐
