# 📌 JobTrackr

A full-stack **MERN** app that helps students and job seekers track internship and job applications in one place, from *wishlist* to *offer*, with search, filters, follow-up reminders and a live status dashboard.

> Built as the technical assessment for the Software Developer Intern role at Frigga Cloud Labs.

![Dashboard](docs/screenshots/02-dashboard.png)

## The problem

Applying to dozens of companies quickly turns into a mess of spreadsheets, bookmarks and email threads. JobTrackr gives each user a private, searchable list of applications, shows where each one stands, reminds them which ones need a follow-up, and makes status updates a one-click action.

## Features

- **Authentication**: register / log in with JWT; passwords hashed with bcrypt; session restored on reload.
- **Application CRUD**: add, edit, delete applications (company, role, status, location, job link, applied date, follow-up date, notes).
- **Status pipeline**: Wishlist → Applied → Interview → Offer / Rejected; change status directly from the card.
- **Follow-up dates**: optional follow-up date per application; overdue follow-ups are highlighted; `?followUp=due` API filter returns applications that are due (follow-up date today or earlier, status applied or interview).
- **Dashboard stats**: per-status counts (MongoDB aggregation); click a stat to filter.
- **Search, sort & pagination**: case-insensitive company/role search (debounced), sort by date or company, server-side pagination.
- **Validation & error handling**: Joi validation with field-level errors, Mongoose schema validation, central error handler, consistent JSON error format.
- **Data isolation**: every query is scoped to the logged-in user.

## Tech stack

| Layer | Tools |
|-------|-------|
| Database | MongoDB (Atlas), Mongoose |
| Backend | Node.js, Express, JWT, bcryptjs, Joi, helmet, cors |
| Frontend | React 18, React Router, Vite, plain CSS |
| Testing | Jest, Supertest, mongodb-memory-server |
| AI tooling | Code0 (CodeZero) VS Code extension |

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
├── client/
│   └── src/
│       ├── api.js                  # fetch wrapper + token storage
│       ├── context/AuthContext.jsx # auth state (login/register/logout/restore)
│       ├── pages/                  # AuthPage, Dashboard
│       └── components/             # Navbar, StatsBar, ApplicationCard, ApplicationForm
└── docs/
    ├── screenshots/                # app and test screenshots
    ├── code0/                      # Code0 evidence screenshots
    └── CODE0_LOG.md                # working log of Code0 usage
```

**Request flow:** `route → validate (Joi) → protect (JWT) → controller → Mongoose → JSON`; any thrown error is converted into a clean response by `middleware/error.js`.

### API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account, returns `{ token, user }` |
| POST | `/api/auth/login` | Log in, returns `{ token, user }` |
| GET | `/api/auth/me` | Current user (auth) |
| GET | `/api/applications` | List. Query: `status`, `q`, `sort` (`newest`/`oldest`/`company`), `followUp=due`, `page`, `limit` |
| POST | `/api/applications` | Create |
| GET | `/api/applications/:id` | Get one |
| PATCH | `/api/applications/:id` | Partial update (send `followUpDate: null` or `""` to clear it) |
| DELETE | `/api/applications/:id` | Delete |
| GET | `/api/applications/stats` | Counts per status |
| GET | `/api/health` | Health check |

Errors look like `{ "success": false, "message": "Validation failed", "details": [{ "field": "email", "message": "…" }] }`.

## Setup & installation

**Prerequisites:** Node.js 18+, and a MongoDB connection string (local MongoDB or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
cd jobtrackr

# backend
cd server
cp .env.example .env          # Windows: copy .env.example .env
# then edit .env: set MONGO_URI and JWT_SECRET
npm install

# frontend (new terminal)
cd client
npm install
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`.env` is git-ignored. Never commit it.

## Run the application

```bash
# terminal 1: API on http://localhost:5000
cd server && npm run dev

# terminal 2: UI on http://localhost:5173
cd client && npm run dev
```

Open http://localhost:5173, create an account and add your first application.

## Run the tests

```bash
cd server
npm test
```

The suite uses an in-memory MongoDB (downloaded on first run). To use a real database instead, set `TEST_MONGO_URI` to a throwaway database (the tests delete all data in it).

It covers: registration/login, password hashing, token protection, CRUD, validation errors, follow-up date validation and clearing, the `followUp=due` filter, search/filter/sort/pagination, regex-injection safety, stats aggregation, malformed ids, and cross-user access isolation.

**Latest result:** ` PASS  tests/applications.test.js
 PASS  tests/auth.test.js

Test Suites: 2 passed, 2 total
Tests:       36 passed, 36 total
Snapshots:   0 total
Time:        5.031 s, estimated 9 s`

![Tests passing](docs/screenshots/05-npm-test-pass.png)

### Manual test checklist

- [x] Register with invalid data → field errors shown
- [x] Register, log out, log in again
- [x] Add an application; refresh → still there
- [x] Change status from the card; stats update
- [x] Search, filter by status, sort, paginate
- [x] Edit and delete an application
- [x] Add follow-up dates in the past, future and none → overdue highlight only on past dates
- [x] Clear a follow-up date by blanking the field
- [x] Stop the API → UI shows a friendly error

## Screenshots

| Register with validation errors | Dashboard |
|---|---|
| ![Register validation](docs/screenshots/01-register-validation.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |

| Add / edit form | Overdue follow-up highlight |
|---|---|
| ![Add form](docs/screenshots/03-add-form.png) | ![Overdue follow-up](docs/screenshots/04-followup-overdue.png) |



## AI development experience: Code0

I used the **Code0 (CodeZero) VS Code extension** (provider: OpenRouter, free model ) to understand the codebase, plan a feature in Planned mode, write tests and review diffs. I treated its output as a draft: I read every diff in the Git Tree, ran the tests, and tested the feature in the browser before keeping anything. The free tier allows 50 requests per day, so I split the work across two days. The full working log is in [`docs/CODE0_LOG.md`](docs/CODE0_LOG.md).

### Tasks where I used Code0
 
| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | Understand the backend request flow (`POST /api/applications`) | Read the repo and explained the path route → validation → auth → controller → model, and the ownership checks. | Opened every file it named and compared. | I could explain the flow myself. Evidence: [chat](docs/code0/01-explain-flow.png), [command approval prompt](docs/code0/01b-command-approval.png) |
| 2 | Trace the React client flow (dashboard load → add application → UI update) | Mapped `AuthContext`, `Dashboard.load()`, `ApplicationForm` and `api.js`. | Checked for React Client | Evidence: [chat](docs/code0/02-client-flow.png) |
| 3 | Plan and build the **follow-up date** feature in Planned mode | Produced a file-by-file plan, then implemented it task by task: model field, Joi validation (nullable/clearable), `followUp=due` filter, form date input, overdue highlight, tests. | Reviewed the plan before approving , read each diff in the Git Tree, ran `npm test`, tested past/future/blank/invalid dates in the browser. | Feature shipped, commit `<hash>`. Evidence: [plan](docs/code0/03-plan.png), [tasks and diffs](docs/code0/04-tasks-git-diff.png) |
| 4 | Debug a failing test and review the test-file diff | Wrote the follow-up tests. | One test failed (expected 2, received 3). I traced it to hardcoded dates in the test (a "future" date had become a past date), not a filter bug, and replaced them with `daysFromNow()` helper dates. While reviewing the diff I also noticed an existing `auth protection` test had been dropped from the file and restored it. | All tests pass, commit `<hash>`. Evidence: [failure and fix](docs/code0/05-test-failure-fix.png) |

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | Understand the backend request flow (`POST /api/applications`) | Read the repo and explained the path route → validation → auth → controller → model, and the ownership checks. | Opened every file it named and compared. | I could explain the flow myself. Evidence: [chat](docs/code0/01-explain-flow.png), [command approval prompt](docs/code0/01b-command-approval.png) |
| 2 | Trace the React client flow (dashboard load → add application → UI update) | Mapped `AuthContext`, `Dashboard.load()`, `ApplicationForm` and `api.js`. | Thought

Listed the repositories
{}
No repositories are indexed for this organisation yet. Nothing can be searched, so do not treat an empty search result as evidence of absence.
Thought

Ran
cd /Users/priya 2>/dev/null; cd ~/priyankaapawa…
exit 1
{
  "command": "cd /Users/priya 2>/dev/null; cd ~/priyankaapawar08/jobtrackr 2>/dev/null || cd \"$(find / -maxdepth 4 -type d -name jobtrackr 2>/dev/null | head -1)\"; pwd; ls -la"
}
The system cannot find the path specified.

Exit code 1.
Thought

Ran
pwd; echo "---"; dir
exit 1
{
  "command": "pwd; echo \"---\"; dir"
}
'pwd' is not recognized as an internal or external command,
operable program or batch file.

Exit code 1.
Thought

Checked the working tree
Thought

Ran
cd /c/Users/priya/OneDrive/Desktop/jobtrackr &&…
exit 1
{
  "command": "cd /c/Users/priya/OneDrive/Desktop/jobtrackr && pwd && ls -la"
}
The system cannot find the path specified.

Exit code 1. | Evidence: [chat](docs/code0/02-client-flow.png) |
| 3 | Plan and build the **follow-up date** feature in Planned mode | Produced a file-by-file plan, then implemented it task by task: model field, Joi validation (nullable/clearable), `followUp=due` filter, form date input, overdue highlight, tests. | Reviewed the plan before approving , read each diff in the Git Tree, ran `npm test`, tested past/future/blank/invalid dates in the browser. | Feature shipped, commit `<hash>`. Evidence: [plan](docs/code0/03-plan.png), [tasks and diffs](docs/code0/04-tasks-git-diff.png) |
| 4 | Debug a failing test and review the test-file diff | Wrote the follow-up tests. | One test failed (expected 2, received 3). I traced it to hardcoded dates in the test (a "future" date had become a past date), not a filter bug, and replaced them with `daysFromNow()` helper dates. While reviewing the diff I also noticed an existing `auth protection` test had been dropped from the file and restored it. | All tests pass, commit `<hash>`. Evidence: [failure and fix](docs/code0/05-test-failure-fix.png) |
 |



## Known limitations

- JWT is stored in `localStorage` (simple, but an httpOnly cookie would be safer against XSS).
- No password reset, email verification or refresh tokens.
- No rate limiting on auth endpoints.
- Search uses a case-insensitive regex; for very large data a MongoDB text index would scale better.
- Follow-up "due" is evaluated on the server's clock and does not account for per-user time zones.
- Frontend has no automated tests (the backend API is covered; the UI was tested manually).
- Not deployed; runs locally.

## Possible next steps

Kanban drag-and-drop board, email reminders for follow-ups, resume/document attachments, CSV export, deployment (Render + Atlas + Vercel).

## License

MIT