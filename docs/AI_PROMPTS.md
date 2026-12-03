# AI-Assisted Development Documentation

## 1. AI Tool & Environment
- **AI Coding Assistant:** Antigravity (Google Deepmind Agentic Coding Assistant, Gemini 4 Hydrogen)
- **Workflow:** Requirements analysis -> Implementation plan -> Plan review (`ln-33-plan-reviewer` skill) -> Backend/Frontend implementation -> Automated testing -> Verification & Documentation.

---

## 2. Prompts Used During Development

### Initial Implementation Prompts
1. **Requirements Breakdown & Plan:**
   > "Analyze the 9-page Full Stack Developer assessment PDF and build a complete MERN implementation plan covering Authentication & RBAC, Admin Course Management, Student Dashboard & Progress, Online Test Module with strict business rules, Admin Dashboard, Security, Testing, and Deliverables."
2. **Backend Scaffolding & Security:**
   > "Implement Express + Mongoose backend with `User`, `Course`, `Enrollment`, `Test`, and `TestAttempt` models, JWT authentication, role-based authorization middleware, express-validator rules, and centralized error handling."
3. **Frontend Implementation:**
   > "Build a responsive React + Vite SPA with `AuthContext`, `ProtectedRoute`, Admin pages (Dashboard, Course CRUD, Enrolled Students, Test Builder), and Student pages (Dashboard with progress bars, Course Browser/Details, Timed Test Runner, Result & History)."

### Follow-Up Prompts (Improvements & Plan Review)
> "Use the `ln-33-plan-reviewer` skill to audit the implementation plan against the PDF requirements and identify any missing points, security gaps, or runtime errors that would occur during execution."

### Debugging & Verification Prompts
> "Run the Jest + Supertest backend suite and Vitest frontend suite, seed the MongoDB database, and verify the Vite production build."

### Testing Prompts
> "Write comprehensive Jest + Supertest integration tests covering all 8 required modules: Authentication, Authorization, Course Management, Enrollment, Test Management, Test Submission & Backend Scoring, Security, and Error Handling."

---

## 3. Issues Identified in AI-Generated Plan/Code & How They Were Corrected

| # | Issue Identified | Risk / Bug | Correction Applied |
|---|---|---|---|
| 1 | **Public Admin Registration Escalation** | Initial plan allowed `role` in `POST /api/auth/register` without restriction, letting any user register as `admin`. | Defaulted public registration to `student` and gated `role: 'admin'` behind `ADMIN_REGISTER_SECRET` env verification (plus seeded admin in `seed.js`). |
| 2 | **Orphaned Records & Null Ref Crashes on Delete** | Deleting a `Course` or `Test` could leave orphaned `TestAttempt`s, causing `populate()` to return `null` and crash dashboard/history UIs. | Added cascade cleanup in `deleteCourse` and `deleteTest`, plus `.filter((s) => s.student && s.course && s.test)` guards in `adminController.js`. |
| 3 | **Duplicate `questionId` Score Inflation & Unanswered Nulls** | Submitting duplicate `questionId`s in `answers` could inflate `score` above `totalQuestions`, and auto-submit with `null` answers could fail validation. | Deduplicated submitted `answers` into a `Map` by `questionId`, iterated strictly over `test.questions` once, and allowed `selectedOptionIndex: null` (graded `isCorrect: false`). |
| 4 | **Test Edits Corrupting Historical Attempt Results** | Editing a test's questions/answers after students submitted attempts would corrupt `TestResult` views if joined dynamically. | Stored immutable question snapshots (`questionText`, `options`, `correctOptionIndex`) inside `TestAttempt.answers` at submission time. |
| 5 | **Timer Reset on Browser Refresh** | Client-only countdown timer would reset if a student refreshed `TakeTest`. | Persisted `endTime` and `selected` answers in `localStorage` keyed by `testId`, cleared upon submission. |
