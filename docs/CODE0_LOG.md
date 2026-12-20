# Code0 development log

Working log of how I used the **Code0 (CodeZero) VS Code extension** while building JobTrackr. Entries are written as I worked. Screenshots are in [`code0/`](code0/).

**Setup used**
- Extension: CodeZero AI IDE (Frigga Labs), signed in to Frigga
- AI provider: OpenRouter (free tier)
- Agent: Code-Zero
- Provider note: the Copilot option was listed but the Copilot CLI was not installed on my machine, so I connected OpenRouter with an API key (stored by Code0 in the system keychain, never committed).
- Free-tier limit: 50 requests per day. Every tool call (listing files, reading files, running a command) counts as a request. I used it up on 19 Dec while exploring and planning (57 of 50 used), so I continued on 20 Dec after the reset.
- Safety: before using Code0 I committed the starting code (`Initial JobTrackr MERN app`) so every Code0 change shows up as a diff. I approved commands one at a time and did not use "Allow always".

---

## 1. Understanding the backend request flow

- **Date / time:** 19 Dec 2026, ~19:10 IST
- **Mode / agent:** Normal ("asks first"), Code-Zero, OpenRouter free
- **Prompt:**
  ```
  Explain the request flow in this repo for POST /api/applications, from the route
  to the database, naming each file and function involved. Then explain how
  authentication and ownership checks work.
  ```
- **What Code0 did:** listed the repo, checked the working tree, listed `server/src` and `client`, and asked permission to run a read-only command (`ls` plus printing `server/package.json`). I allowed it after reading it. ([approval prompt](code0/01b-command-approval.png))
- **What I checked myself:** opened each file it named (`app.js`, `routes/applicationRoutes.js`, `middleware/auth.js`, `middleware/validate.js`, `controllers/applicationController.js`, `models/Application.js`) and compared the flow line by line. `<one thing it got right, one thing vague or wrong>`
- **Outcome:** I can explain the flow without Code0: route → `protect` (JWT) → `validate` (Joi) → controller adds `user: req.user._id` → Mongoose → JSON.
- **Evidence:** ![chat](code0/01-explain-flow.png)

---

## 2. Tracing the React client flow

- **Date / time:** 19 Dec 2026, ~19:13 IST
- **Mode / agent:** Normal, Code-Zero, OpenRouter free
- **Prompt:**
  ```
  Trace what happens in the React client when a logged-in user opens the dashboard
  and then adds a new application. Name each file, component, hook and function
  involved, from page load through the API calls to the UI update. Also explain how
  the JWT token is stored and sent, and what happens if the API returns an error.
  Do not change any files.
  ```
- **What I checked myself:** compared against `main.jsx`, `AuthContext.jsx` (session restore via `api.me()`), `App.jsx` (`Protected` route), `Dashboard.jsx` (`load()`, debounced search), `ApplicationForm.jsx`, `api.js` (Bearer header, `ApiError`). `<what it got right / missed / invented>`
- **Outcome:** `<e.g. confirmed my understanding of the token flow and error handling>`
- **Evidence:** ![chat](code0/02-client-flow.png)

---

## 3. Planning and building the follow-up date feature (Planned mode)

- **Date / time:** plan prompt 19 Dec ~19:20 IST (blocked by daily limit); resumed 20 Dec ~17:00 IST
- **Mode / agent:** Planned, Code-Zero, OpenRouter free
- **Branch:** `feature/follow-up-date`
- **Observation:** on 19 Dec, Planned mode blocked its commands with a message that there was no approved plan yet, which is the intended safety behaviour: nothing in the repo can change until a plan is approved. The session then stopped at the daily request limit.
- **Prompt (20 Dec):**
  ```
  Plan a feature for this MERN app: each application gets an optional followUpDate.
  Relevant files (no need to explore elsewhere):
  - server/src/models/Application.js
  - server/src/validators/schemas.js
  - server/src/controllers/applicationController.js
  - server/tests/applications.test.js
  - client/src/components/ApplicationForm.jsx
  - client/src/components/ApplicationCard.jsx
  - client/src/styles.css

  Requirements:
  - Mongoose field and Joi validation: ISO date, optional, clearable with null or ""
  - accept it in create and PATCH
  - GET /api/applications?followUp=due returns applications whose followUpDate is
    today or earlier and whose status is applied or interview (add followUp to listQuery)
  - React form gets a date input; the card shows the date and highlights overdue ones
  - add backend tests
  Follow the existing code style. The verify command is `cd server && npm test`.
  Submit the plan for my approval.
  ```
- **The plan:** `<list the files and tasks it proposed>` ([screenshot](code0/03-plan.png))
- **What I checked in the plan before approving:** files matched the feature, commands were limited to `npm test`, it handled clearing the date, it added `followUp` to `listQuery` (otherwise `stripUnknown` would silently drop the parameter), and "due" meant up to the end of today and only applied/interview. `<anything I asked it to revise>`
- **What I checked in the output:** ran tasks one at a time, read each diff in the Git Tree ([screenshot](code0/04-tasks-git-diff.png)), ran `npm test` after each, then tested in the browser with past, future, blank and invalid dates, and cleared a date on an existing application.
- **What I changed or rejected:** `<what you changed or rejected, or "nothing needed changing" if true>`
- **Outcome:** follow-up date field, `followUp=due` filter, form date input and overdue highlight work. Commit: `<hash>`.
- **Evidence:** ![plan](code0/03-plan.png) ![tasks and diffs](code0/04-tasks-git-diff.png)

---

## 4. Debugging a failing test and reviewing the test diff

- **Date / time:** 20 Dec 2026, ~17:08 IST
- **Symptom:** `npm test` ended with 34 of 35 passing. `filters by followUp due` failed: expected 2 results, received 3.
- **Diagnosis (mine):** the 3 results were all applied/interview with past follow-up dates, so the controller filter was correct. The test had a hardcoded date (`2025-02-01`) for the "not yet due" application, which was in the future when the test was written but is in the past now. The bug was in the test data, not the filter.
- **Fix:** replaced hardcoded dates with a `daysFromNow(n)` helper so the test does not depend on today's date. ([screenshot](code0/05-test-failure-fix.png))
- **Review finding:** while comparing the test file with the earlier version I noticed the existing `auth protection` test (`blocks unauthenticated access`) had been dropped when the file was edited. I restored it.
- **Verification:** reran `npm test`: `<final summary, e.g. 36 passed>`. I also temporarily broke the filter (allowing `offer`) to confirm a test fails, then reverted it. `<only keep this line if you actually did it>`
- **Outcome:** all tests pass, commit `<hash>`.
- **Lesson:** AI-generated tests can hard-code dates and can silently delete existing tests, so I review test diffs line by line, not only the application code.
- **Evidence:** ![failure and fix](code0/05-test-failure-fix.png)

---



`<Only fill this in if you really run it. Otherwise delete this section and its row in the README.>`

- **Prompt:** `<e.g. Run the Security Reviewer on the whole repo. Rate each finding by severity. Do not change code yet.>`
- **What it flagged:** `<findings>`
- **What I accepted / rejected and why:** `<e.g. accepted: no rate limit on login; accepted trade-off: JWT in localStorage, listed in Known limitations>`
- **Outcome:** `<what you fixed, commit hash>`

---

