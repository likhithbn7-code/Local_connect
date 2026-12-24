# Local Connect

**Local Connect** is a hyperlocal services marketplace connecting customers with nearby service providers.

---

## Project Status

- **Current Phase:** Phase 1 — Project Foundation & Backend Setup (completed)
- **Active Branch:** `dev` (`main`, `origin/frontend`, and `origin/backend` preserved intact)

> Note: The original static HTML/Tailwind UI prototype from Google Stitch remains untouched on the `origin/frontend` branch inside `FE/` as a design reference.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** *(Phase 4+)* | React.js, JavaScript, HTML5, CSS3, Responsive Design |
| **Backend** | Node.js (v20+), Express.js, JavaScript, REST APIs |
| **Database** | MongoDB Atlas, Mongoose |
| **Auth** *(Phase 2)* | JWT, bcryptjs, Role-Based Authorization |
| **Maps** *(Phase 5)* | Leaflet.js, OpenStreetMap, Browser Geolocation API |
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
│       │   ├── env.js              # Environment loading & validation
│       │   └── db.js               # MongoDB Atlas connection via Mongoose
│       ├── controllers/
│       │   └── healthController.js # Health check handler
│       ├── middleware/
│       │   ├── notFound.js         # 404 route handler
│       │   └── errorHandler.js     # Centralized JSON error handler
│       ├── models/                 # Mongoose schemas (Phase 2+)
│       ├── routes/
│       │   ├── healthRoutes.js     # /api/v1/health
│       │   └── index.js            # Central versioned API router
│       ├── services/               # Reusable business logic (Phase 2+)
│       ├── utils/                  # Shared helpers (Phase 2+)
│       ├── validators/             # Input validators (Phase 2+)
│       ├── app.js                  # Express app & middleware pipeline
│       └── server.js               # HTTP server bootstrap & graceful shutdown
└── frontend/                       # React.js app (Phase 4+)
```

---

## Getting Started (Backend)

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and fill in your MongoDB Atlas credentials:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port the Express server listens on | `5000` |
| `NODE_ENV` | Runtime mode (`development` / `production`) | `development` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/local_connect?retryWrites=true&w=majority` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS (comma-separated) | `http://localhost:5173` |

> **Security:** Never commit `.env` files, passwords, API keys, or database credentials to GitHub.

### 3. Run the server

```bash
# Development mode (auto-restarts on file changes using Node's built-in --watch)
npm run dev

# Production mode
npm start
```

---

## API Endpoints (Phase 1)

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API welcome message | Public |
| `GET` | `/api/v1/health` | Server health, uptime, and database status | Public |

---

## Development Roadmap

1. **Phase 1:** Project setup, backend MVC foundation, MongoDB Atlas connection, health API ✅
2. **Phase 2:** Authentication & authorization (customer, provider, admin, JWT, bcryptjs) & profiles
3. **Phase 3:** Service categories & provider service listings (CRUD, pricing, availability)
4. **Phase 4:** React.js frontend foundation, design tokens, auth & profile UI
5. **Phase 5:** Location-based discovery, interactive Leaflet map, radius/price/rating filters
6. **Phase 6:** Service requests & status tracking
7. **Phase 7:** Ratings, reviews & notifications
8. **Phase 8:** Payment integration (test/sandbox mode)
9. **Phase 9:** Admin dashboard
10. **Phase 10:** Security hardening, testing & deployment prep
