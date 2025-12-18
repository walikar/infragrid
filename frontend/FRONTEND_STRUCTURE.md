# Frontend Structure - Next.js 14 with Pages Router

## 📁 Complete Frontend Structure

The frontend is built with **Next.js 14**, **TypeScript**, and **Tailwind CSS** using the **Pages Router** (not App Router) with all code in the `src/` directory.

```
frontend/
├── package.json                    # Dependencies
├── tsconfig.json                   # TypeScript config
├── next.config.js                  # Next.js config (with API rewrites)
├── tailwind.config.js              # Tailwind CSS config
├── postcss.config.js               # PostCSS config
├── Dockerfile                      # Docker container
│
└── src/                           # All source code here
    ├── styles/
    │   └── globals.css            # Global styles with Tailwind
    │
    ├── pages/                     # Pages Router (file-based routing)
    │   ├── _app.tsx              # App wrapper
    │   ├── _document.tsx         # HTML document
    │   ├── index.tsx             # Home page (auto-redirect)
    │   ├── login.tsx             # Login page
    │   │
    │   ├── clinician/            # Clinician pages
    │   │   ├── index.tsx        # Dashboard /clinician
    │   │   ├── new-case.tsx     # Create case /clinician/new-case
    │   │   └── cases/
    │   │       └── [id].tsx     # Case detail /clinician/cases/:id
    │   │
    │   ├── reviewer/             # Reviewer pages
    │   │   ├── index.tsx        # Dashboard /reviewer
    │   │   └── cases/
    │   │       └── [id].tsx     # Case review /reviewer/cases/:id
    │   │
    │   └── admin/                # Admin pages
    │       └── index.tsx        # Dashboard /admin
    │
    ├── components/               # Reusable components
    │   ├── Navbar.tsx           # Navigation bar
    │   └── Layout.tsx           # Page layout wrapper
    │
    └── utils/                    # Utilities
        └── api.ts               # Axios API client with interceptors
```

## 🎯 Key Features

### 1. **Pages Router (Not App Router)**
- Uses traditional `pages/` directory
- File-based routing
- `_app.tsx` for global layout
- `_document.tsx` for HTML customization
- Dynamic routes with `[id].tsx`

### 2. **TypeScript Throughout**
- Full type safety
- `.tsx` files for React components
- Custom types for API responses
- IntelliSense support

### 3. **Tailwind CSS**
- Utility-first CSS
- Custom theme with primary colors
- Responsive design
- Modern, medical-grade UI

### 4. **API Integration**
- Centralized API client (`utils/api.ts`)
- JWT token auto-injection
- Unauthorized redirect handling
- Request/response interceptors

### 5. **Routing**
All routes follow the Pages Router convention:

| URL | File | Description |
|-----|------|-------------|
| `/` | `pages/index.tsx` | Home (auto-redirect) |
| `/login` | `pages/login.tsx` | Login page |
| `/clinician` | `pages/clinician/index.tsx` | Clinician dashboard |
| `/clinician/new-case` | `pages/clinician/new-case.tsx` | Create case |
| `/clinician/cases/[id]` | `pages/clinician/cases/[id].tsx` | Case detail |
| `/reviewer` | `pages/reviewer/index.tsx` | Reviewer dashboard |
| `/reviewer/cases/[id]` | `pages/reviewer/cases/[id].tsx` | Review case |
| `/admin` | `pages/admin/index.tsx` | Admin dashboard |

## 📦 Dependencies

### Core
- `next`: 14.0.4 (Pages Router)
- `react`: 18.2.0
- `react-dom`: 18.2.0
- `typescript`: 5.3.3

### UI & Styling
- `tailwindcss`: 3.3.6
- `react-icons`: 4.12.0

### Data & API
- `axios`: 1.6.2
- `date-fns`: 2.30.0
- `recharts`: 2.10.3 (for charts)

## 🚀 Development Commands

```bash
# Install dependencies
cd frontend
npm install

# Start development server
npm run dev          # http://localhost:3000

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## 🎨 Component Architecture

### Layout Component
Wraps all pages with consistent navigation:
```tsx
<Layout>
  <Head><title>Page Title</title></Head>
  {/* Page content */}
</Layout>
```

### Navbar Component
- Shows user name and role
- Logout functionality
- Persistent across all pages

### API Client
Centralized Axios instance with:
- Base URL configuration
- JWT token injection
- Auto-redirect on 401
- Type-safe requests

## 🔧 Configuration

### next.config.js
- Rewrites for API proxy (avoids CORS)
- `/api/*` → `http://localhost:5000/api/*`
- `/uploads/*` → `http://localhost:5000/uploads/*`

### tsconfig.json
- Path alias: `@/*` → `./src/*`
- Allows clean imports: `import api from '@/utils/api'`

### tailwind.config.js
- Custom primary color palette
- Content paths for `src/pages` and `src/components`

## 📱 Pages Overview

### Login Page (`/login`)
- Email/password form
- Role-based redirect
- Demo credentials display
- JWT token storage

### Clinician Dashboard (`/clinician`)
- List all cases
- Filter by status
- Quick case creation
- Status badges

### New Case Page (`/clinician/new-case`)
- Patient metadata form
- Image upload with preview
- Form validation
- Create and redirect

### Case Detail (`/clinician/cases/[id]`)
- Patient information
- X-ray image display
- **Run AI Analysis** button
- AI predictions & heatmap
- Comments section
- Case timeline

### Reviewer Dashboard (`/reviewer`)
- Cases table
- Search & filter
- Quick approve/finalize actions
- AI prediction preview

### Review Case (`/reviewer/cases/[id]`)
- Side-by-side image comparison
- AI analysis results
- Review comments
- Approve/finalize buttons
- Case timeline

### Admin Dashboard (`/admin`)
- Statistics cards
- Cases by status (chart)
- User distribution
- Recent cases table
- Audit logs

## 🎯 Key Differences from App Router

| Feature | Pages Router ✅ | App Router ❌ |
|---------|----------------|---------------|
| Directory | `src/pages/` | `src/app/` |
| Layout | `_app.tsx` | `layout.tsx` |
| Document | `_document.tsx` | N/A |
| Data Fetching | `getServerSideProps` | `async` components |
| Routing | File-based | Folder-based |
| Client Components | Default | Need `'use client'` |

## ✨ UI/UX Features

1. **Loading States**: Spinners during data fetch
2. **Error Handling**: User-friendly error messages
3. **Responsive Design**: Mobile-first approach
4. **Status Badges**: Color-coded case statuses
5. **Interactive Tables**: Hover effects, clickable rows
6. **Form Validation**: Client-side validation
7. **Image Preview**: Before upload confirmation
8. **Charts**: Data visualization with Recharts

## 🔒 Authentication Flow

1. User logs in at `/login`
2. Backend returns JWT token
3. Token stored in `localStorage`
4. API client adds token to all requests
5. On 401 error, redirect to `/login`

## 🎨 Tailwind Classes

Common patterns used:
- `bg-primary-600` - Primary button color
- `text-gray-900` - Dark text
- `rounded-lg` - Rounded corners
- `shadow-sm` - Subtle shadow
- `hover:bg-primary-700` - Hover effects
- `focus:ring-2` - Focus states

## 📊 State Management

- **Local State**: `useState` for component state
- **API State**: Fetch on mount with `useEffect`
- **Global State**: Not needed (role-based pages)
- **Form State**: Controlled components

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production (Docker)
```bash
docker build -t alphagrid-frontend .
docker run -p 3000:3000 alphagrid-frontend
```

### Environment Variables
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## 🔍 File Sizes

- **Total Files**: 14 TypeScript/TSX files
- **Total Lines**: ~2,000 LOC
- **Average File Size**: ~140 lines per file

## ✅ Verification

To verify the frontend is working:

1. **Install dependencies**:
   ```bash
   cd frontend && npm install
   ```

2. **Start dev server**:
   ```bash
   npm run dev
   ```

3. **Test pages**:
   - `/login` - Should show login form
   - `/clinician` - Should require auth
   - Check browser console for errors

4. **Check routing**:
   - Dynamic routes work: `/clinician/cases/123`
   - API proxy works: `/api/auth/login`

## 🎯 Next Steps

Once you start the server:
1. Login with demo credentials
2. Create a case as clinician
3. Upload an X-ray
4. Run AI analysis
5. Review as reviewer
6. Check admin dashboard

---

**All frontend code is in `src/` directory with Pages Router structure! ✅**

