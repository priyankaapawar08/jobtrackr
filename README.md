# 📌 JobTrackr

A full-stack **MERN** app that helps students and job seekers track internship and job applications in one place — from *wishlist* to *offer* — with search, filters and a live status dashboard.

> Built as the technical assessment for the Software Developer Intern role at Frigga Cloud Labs.

## The problem

Applying to dozens of companies quickly turns into a mess of spreadsheets, bookmarks and email threads. JobTrackr gives each user a private, searchable list of applications, shows where each one stands, and makes status updates a one-click action.

## Features

- **Authentication** — register / log in with JWT; passwords hashed with bcrypt; session restored on reload.
- **Application CRUD** — add, edit, delete applications (company, role, status, location, job link, applied date, notes).
- **Status pipeline** — Wishlist → Applied → Interview → Offer / Rejected; change status directly from the card.
- **Dashboard stats** — per-status counts (MongoDB aggregation); click a stat to filter.
- **Search, sort & pagination** — case-insensitive company/role search (debounced), sort by date or company, server-side pagination.
- **Validation & error handling** — Joi validation with field-level errors, Mongoose schema validation, central error handler, consistent JSON error format.
- **Data isolation** — every query is scoped to the logged-in user.

## Tech stack

| Layer | Tools |
|-------|-------|
| Database | MongoDB, Mongoose |
| Backend | Node.js, Express, JWT, bcryptjs, Joi, helmet, cors |
| Frontend | React 18, React Router, Vite, plain CSS |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
jobtrackr/
├── server/
│   ├── src/
│   │   ├── config/db.js            # Mongo connection
│   │   ├── models/                 # User, Application (Mongoose schemas + indexes)
│   │   ├── validators/schemas.js   # Joi schemas (request contracts)
│   │   ├── middleware/             # auth (JWT), validate, central error handler
│   │   ├── controllers/            # business logic
│   │   ├── routes/                 # URL → controller wiring
│   │   ├── utils/                  # AppError, asyncHandler
│   │   ├── app.js                  # Express app (importable for tests)
│   │   └── server.js               # entry point: env check, DB connect, listen
│   └── tests/                      # Jest + Supertest integration tests
└── client/
    └── src/
        ├── api.js                  # fetch wrapper + token storage
        ├── context/AuthContext.jsx # auth state (login/register/logout/restore)
        ├── pages/                  # AuthPage, Dashboard
        └── components/             # Navbar, StatsBar, ApplicationCard, ApplicationForm
```

**Request flow:** `route → validate (Joi) → protect (JWT) → controller → Mongoose → JSON`; any thrown error is converted into a clean response by `middleware/error.js`.

### API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account, returns `{ token, user }` |
| POST | `/api/auth/login` | Log in, returns `{ token, user }` |
| GET | `/api/auth/me` | Current user (auth) |
| GET | `/api/applications` | List — query: `status`, `q`, `sort` (`newest`/`oldest`/`company`), `page`, `limit` |
| POST | `/api/applications` | Create |
| GET | `/api/applications/:id` | Get one |
| PATCH | `/api/applications/:id` | Partial update |
| DELETE | `/api/applications/:id` | Delete |
| GET | `/api/applications/stats` | Counts per status |
| GET | `/api/health` | Health check |

Errors look like `{ "success": false, "message": "Validation failed", "details": [{ "field": "email", "message": "…" }] }`.

## Setup & installation

**Prerequisites:** Node.js 18+, and MongoDB running locally *or* a free MongoDB Atlas connection string.

```bash
git clone <your-repo-url>
cd jobtrackr

# backend
cd server
cp .env.example .env          # then edit MONGO_URI and JWT_SECRET
npm install

# frontend (new terminal)
cd client
npm install
```

## Run the application

```bash
# terminal 1 – API on http://localhost:5000
cd server && npm run dev

# terminal 2 – UI on http://localhost:5173
cd client && npm run dev
```

Open http://localhost:5173, create an account and add your first application.

## Run the tests

```bash
cd server
npm test
```

The suite uses an in-memory MongoDB (downloaded on first run). To use a real database instead, set `TEST_MONGO_URI` to a throwaway database.

It covers: registration/login, password hashing, token protection, CRUD, validation errors, search/filter/sort/pagination, regex-injection safety, stats aggregation, malformed ids, and cross-user access isolation.

**Latest result:** `<paste your npm test summary here>`

### Manual test checklist

- [ ] Register with invalid data → field errors shown
- [ ] Register, log out, log in again
- [ ] Add an application; refresh → still there
- [ ] Change status from the card; stats update
- [ ] Search, filter by status, sort, paginate
- [ ] Edit and delete an application
- [ ] Stop the API → UI shows a friendly error

## Screenshots

<!-- Add your own screenshots to a docs/ folder and link them, e.g. ![Dashboard](docs/dashboard.png) -->
- Login / register: `docs/auth.png`
- Dashboard: `docs/dashboard.png`
- Add / edit form: `docs/form.png`

Demo link: `<add a short Loom / YouTube / Drive video link>`

## AI development experience — Code0

> Fill this section with what *actually* happened. Use `CODE0_LOG.md` as your notes.

I used the **Code0 (CodeZero) VS Code extension** throughout development for `<e.g. understanding the repo, planning features, debugging, test writing, review>`. I treated its output as a draft: I read it, ran it, and tested it before keeping anything.

### Tasks where I used Code0

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | `<…>` | `<…>` | `<…>` | `<…>` |
| 2 | `<…>` | `<…>` | `<…>` | `<…>` |
| 3 | `<…>` | `<…>` | `<…>` | `<…>` |
| 4 | `<optional>` | | | |
| 5 | `<optional>` | | | |

## Known limitations

- JWT is stored in `localStorage` (simple, but an httpOnly cookie would be safer against XSS).
- No password reset, email verification or refresh tokens.
- No rate limiting on auth endpoints.
- Search uses a case-insensitive regex; for very large data a MongoDB text index would scale better.
- Frontend has no automated tests (backend API is covered; UI checked manually).
- Not deployed; runs locally.

## Possible next steps

Kanban drag-and-drop board, reminders for follow-ups, resume/document attachments, CSV export, deployment (Render + Atlas + Vercel).

## License

MIT
