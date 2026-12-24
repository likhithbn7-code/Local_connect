# Local Connect

**Local Connect** is a hyperlocal services marketplace connecting customers with nearby service providers.

---

## Project Status

- **Current Phase:** Phase 10 — Security Hardening, Testing & Deployment Prep (completed — all 16 modules built)
- **Active Branch:** `dev` (`main`, `origin/frontend`, and `origin/backend` preserved intact)

> Note: The original static HTML/Tailwind UI prototype from Google Stitch remains untouched on the `origin/frontend` branch inside `FE/` as a design reference.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js (v19), Vite (v6), React Router (v7), Pure CSS3 Design Tokens, Responsive Design |
| **Backend** | Node.js (v20+), Express.js (v5), JavaScript, REST APIs |
| **Database** | MongoDB Atlas, Mongoose (v9) |
| **Auth** | JWT (`jsonwebtoken`), `bcryptjs`, Role-Based Authorization (`customer`, `provider`, `admin`) |
| **Maps** | Leaflet.js, OpenStreetMap, Browser Geolocation API, MongoDB `$geoNear` (`2dsphere`) |
| **Security & Tooling** | Helmet, CORS, Morgan, dotenv, Git, GitHub, npm, Postman |

---

## Folder Structure

```text
Local_connect/
├── .gitignore
├── .env.example
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/
│       │   ├── env.js                  # Environment loading & validation
│       │   └── db.js                   # MongoDB Atlas connection via Mongoose
│       ├── controllers/
│       │   ├── healthController.js     # Health check handler
│       │   ├── authController.js       # Register, login, me, change-password
│       │   ├── profileController.js    # User & provider profile handlers
│       │   ├── categoryController.js   # Service category CRUD (admin write, public read)
│       │   └── serviceController.js    # Service listing CRUD, search & filtering
│       ├── middleware/
│       │   ├── auth.js                 # JWT protect & role authorize guards
│       │   ├── notFound.js             # 404 route handler
│       │   └── errorHandler.js         # Centralized JSON error handler
│       ├── models/
│       │   ├── User.js                 # Account schema (hashed password, role)
│       │   ├── ProviderProfile.js      # Business profile + 2dsphere GeoJSON location
│       │   ├── Category.js             # Service categories with URL-safe slug
│       │   └── Service.js              # Provider service listings, pricing & indexes
│       ├── routes/
│       │   ├── healthRoutes.js         # /api/v1/health
│       │   ├── authRoutes.js           # /api/v1/auth/*
│       │   ├── profileRoutes.js        # /api/v1/profiles/*
│       │   ├── categoryRoutes.js       # /api/v1/categories/*
│       │   ├── serviceRoutes.js        # /api/v1/services/*
│       │   └── index.js                # Central versioned API router
│       ├── scripts/
│       │   └── seedCategories.js       # Optional idempotent category seeder
│       ├── services/                   # Reusable business logic (Phase 5+)
│       ├── utils/
│       │   ├── ApiError.js             # Custom HTTP status error class
│       │   └── jwt.js                  # Token signing & verification helpers
│       ├── validators/
│       │   ├── authValidator.js        # Auth input validation
│       │   ├── profileValidator.js     # Profile & GeoJSON validation
│       │   ├── categoryValidator.js    # Category validation
│       │   └── serviceValidator.js     # Service listing & query filter validation
│       ├── app.js                      # Express app & middleware pipeline
│       └── server.js                   # HTTP server bootstrap & graceful shutdown
└── frontend/                           # React.js + Vite SPA
    ├── .env.example
    ├── index.html                      # Google Fonts (Alata, Instrument Sans) & Material Symbols
    ├── package.json
    ├── vite.config.js                  # Dev server on http://localhost:5173
    └── src/
        ├── main.jsx
        ├── App.jsx                     # Routes & role-protected navigation
        ├── styles/
        │   ├── tokens.css              # Design tokens ported from origin/frontend FE/
        │   ├── global.css              # Base reset, typography & animations
        │   └── components.css          # Responsive navbar, forms, cards & dashboards
        ├── services/api.js             # Fetch REST client with Bearer JWT handling
        ├── context/AuthContext.jsx     # Session state, login, register, logout
        ├── components/
        │   ├── Alert.jsx
        │   ├── Footer.jsx
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   └── ServiceCard.jsx
        └── pages/
            ├── LandingPage.jsx
            ├── RoleSelectionPage.jsx
            ├── AuthPage.jsx
            ├── CustomerDashboardPage.jsx
            ├── ProviderDashboardPage.jsx
            ├── ProfilePage.jsx
            └── NotFoundPage.jsx
```

---

## Getting Started (Backend)

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and fill in your real values:

```powershell
Copy-Item .env.example .env
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port the Express server listens on | `5000` |
| `NODE_ENV` | Runtime mode (`development` / `production`) | `development` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/local_connect?retryWrites=true&w=majority` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS (comma-separated) | `http://localhost:5173` |
| `JWT_SECRET` | Random secret string (32+ chars) for signing JWTs | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |
| `RAZORPAY_KEY_ID` | Razorpay test Key ID (safe to expose to Checkout) | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay test Key Secret (server-only, used for HMAC-SHA256 verification) | From Razorpay Dashboard |

> **Security:** Never commit `.env` files, passwords, API keys, or database credentials to GitHub.

### 3. Run the server

```bash
# Development mode (auto-restarts on file changes using Node's built-in --watch)
npm run dev

# Production mode
npm start

# Optional: seed the 8 core service categories (idempotent, safe to re-run)
npm run seed:categories

# Optional: create an admin account securely via environment variables
$env:ADMIN_NAME="Site Admin"; $env:ADMIN_EMAIL="admin@yourdomain.com"; $env:ADMIN_PASSWORD="StrongPassword123!"
npm run create:admin
```

---

## Getting Started (Frontend)

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Optional environment override

Copy `frontend/.env.example` to `frontend/.env` if your backend runs on a non-default URL:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 3. Run the React app

```bash
npm run dev       # http://localhost:5173
npm run build     # production build in frontend/dist
```

Make sure the backend is also running on `http://localhost:5000` so live API calls work.

---

## API Endpoints

For protected endpoints, send:
```http
Authorization: Bearer <your_jwt_token>
```

### System (Phase 1)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API welcome message | Public |
| `GET` | `/api/v1/health` | Server health, uptime, and database status | Public |

### Authentication (Phase 2)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register as `customer` or `provider` (admin signup blocked) | Public |
| `POST` | `/api/v1/auth/login` | Sign in with email & password, receive JWT | Public |
| `GET` | `/api/v1/auth/me` | Get currently authenticated user (+ provider profile if provider) | Authenticated |
| `PATCH` | `/api/v1/auth/change-password` | Change password and receive a fresh JWT | Authenticated |

### Profiles (Phase 2)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/profiles/me` | Get logged-in user's profile | Authenticated |
| `PATCH` | `/api/v1/profiles/me` | Update `fullName`, `phone`, or `avatarUrl` | Authenticated |
| `PATCH` | `/api/v1/profiles/provider` | Update business details, service area, GeoJSON location & availability | `provider` role only |
| `GET` | `/api/v1/profiles/provider/:userId` | View public provider profile (private fields omitted) | Public |

### Service Categories (Phase 3)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | List all active service categories | Public |
| `GET` | `/api/v1/categories/:idOrSlug` | Get a single active category by ID or slug | Public |
| `POST` | `/api/v1/categories` | Create a new category | `admin` only |
| `PATCH` | `/api/v1/categories/:id` | Update category name, description, icon, or status | `admin` only |
| `DELETE` | `/api/v1/categories/:id` | Soft-deactivate a category (`isActive: false`) | `admin` only |

### Service Listings (Phase 3)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/services` | Browse, search, filter (`category`, `minPrice`, `maxPrice`, `priceUnit`, `sort`, `page`, `limit`) | Public |
| `GET` | `/api/v1/services/mine` | List all of the logged-in provider's own services (including paused) | `provider` only |
| `GET` | `/api/v1/services/:id` | Get service details + public provider profile summary | Public |
| `POST` | `/api/v1/services` | Create a new service listing under an active category | `provider` only |
| `PATCH` | `/api/v1/services/:id` | Update own service listing (price, description, availability, etc.) | Owner (`provider`) |
| `DELETE` | `/api/v1/services/:id` | Delete a service listing | Owner (`provider`) or `admin` |

### Nearby Provider Discovery (Phase 5)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/providers/nearby` | Geospatial `$geoNear` search with `lat`, `lng`, `radiusKm`, `category`, `search`, `minPrice`, `maxPrice`, `minRating`, `availableOnly`, `sort`, `page`, `limit` | Public |

### Service Requests & Status Tracking (Phase 6)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/requests` | Submit a service booking request (captures title/price snapshot) | `customer` only |
| `GET` | `/api/v1/requests/mine` | List customer's placed requests or provider's incoming requests (`?status=`) | `customer` / `provider` |
| `GET` | `/api/v1/requests/:id` | Get request details + status history timeline | Participant / `admin` |
| `PATCH` | `/api/v1/requests/:id/status` | Advance status along role-based state machine (`pending → accepted → in_progress → completed`) | Participant |

### Ratings, Reviews & Notifications (Phase 7)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reviews` | Submit a verified 1–5 star review for a completed request (recalculates provider rating) | `customer` only |
| `GET` | `/api/v1/reviews/provider/:providerId` | List reviews and rating summary for a provider | Public |
| `GET` | `/api/v1/reviews/mine` | List reviews submitted by the logged-in customer | `customer` only |
| `DELETE` | `/api/v1/reviews/:id` | Delete a review and recalculate provider rating | Author / `admin` |
| `GET` | `/api/v1/notifications` | List notifications + unread count (`?unreadOnly=true`) | Authenticated |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all notifications as read | Authenticated |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark one notification as read | Owner |

### Payments — Razorpay (Phase 8)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/payments/config` | Returns `{ configured, keyId }` (never exposes secret) | Authenticated |
| `POST` | `/api/v1/payments/order` | Creates a Razorpay order using the locked booking price | `customer` only |
| `POST` | `/api/v1/payments/verify` | Verifies HMAC-SHA256 signature and records payment | `customer` only |
| `GET` | `/api/v1/payments/mine` | Payment history and receipts | `customer` / `provider` |

### Admin Dashboard (Phase 9)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/stats` | Live KPI counts (users, providers, services, requests, revenue) | `admin` only |
| `GET` | `/api/v1/admin/users` | Paginated user/provider directory with search & filters | `admin` only |
| `PATCH` | `/api/v1/admin/users/:id/status` | Activate or deactivate a user account | `admin` only |
| `PATCH` | `/api/v1/admin/providers/:userId/verify` | Set provider `verificationStatus` (`pending`/`verified`/`rejected`) | `admin` only |
| `GET` | `/api/v1/admin/categories` | List all categories (including inactive) | `admin` only |
| `GET` | `/api/v1/admin/requests` | Platform-wide service request oversight | `admin` only |

---

## Development Roadmap

1. **Phase 1:** Project setup, backend MVC foundation, MongoDB Atlas connection, health API ✅
2. **Phase 2:** Authentication & authorization (customer, provider, admin, JWT, bcryptjs) & profiles ✅
3. **Phase 3:** Service categories & provider service listings (CRUD, pricing, availability) ✅
4. **Phase 4:** React.js frontend foundation, design tokens, auth & profile UI ✅
5. **Phase 5:** Location-based discovery, interactive Leaflet map, radius/price/rating filters ✅
6. **Phase 6:** Service requests & status tracking ✅
7. **Phase 7:** Ratings, reviews & notifications ✅
8. **Phase 8:** Payment integration (Razorpay test/sandbox mode) ✅
9. **Phase 9:** Admin dashboard ✅
10. **Phase 10:** Security hardening, testing & deployment prep ✅

---

## Testing with Postman

Import [`docs/Local_Connect.postman_collection.json`](docs/Local_Connect.postman_collection.json) into Postman.
- Set the `baseUrl` collection variable (`http://localhost:5000/api/v1` locally, or your deployed API URL).
- Running **Auth → Login** automatically stores your JWT into `{{token}}` for every protected request.

---

## Security Features Included

- Password hashing with `bcryptjs` (cost factor `12`) and `select: false` on `password`
- Stateless JWT authentication (`Authorization: Bearer <token>`) with role-based guards (`customer`, `provider`, `admin`)
- Rate limiting on `/api/v1` (`300 req / 15 min`) and stricter limits on `/auth/login` + `/auth/register` (`30 req / 15 min`)
- `helmet` security headers, `x-powered-by` disabled, and origin-restricted CORS (`CLIENT_URL`)
- Input allowlisting preventing mass assignment (`role`, `isActive`) and escaped regex search
- Razorpay server-side order pricing + constant-time `HMAC-SHA256` signature verification (`crypto.timingSafeEqual`)
- `.env` files strictly excluded from Git via `.gitignore`

---

## Deployment Guide

### 1. Database — MongoDB Atlas
- Create/reuse your M0+ cluster, set a strong database user password, and configure Network Access for your backend host.
- Run `npm run seed:categories` once and create your first admin via `npm run create:admin`.

### 2. Backend — Render / Railway
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `NODE_ENV=production`, `PORT=5000`, `MONGO_URI`, `JWT_SECRET` (32+ random chars), `JWT_EXPIRES_IN=7d`, `CLIENT_URL=<your-frontend-url>`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

### 3. Frontend — Vercel / Netlify
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://<your-backend-url>/api/v1`
- SPA refresh rewrites are preconfigured in `frontend/vercel.json` and `frontend/public/_redirects`.
