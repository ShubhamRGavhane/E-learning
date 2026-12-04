# Test Cases & Execution Results

This document maps every module required in **Section 5 (Testing Requirements)** of the assessment PDF to the automated test suites and their verified execution results.

---

## 1. Execution Summary

| Suite | Command | Result | Scope |
|---|---|---|---|
| **Backend Integration & Security** | `cd server && npm test` | **23 / 23 Passed** (Jest + Supertest + `mongodb-memory-server`) | All 8 required backend modules |
| **Frontend Component & Validation** | `cd client && npm test` | **2 / 2 Passed** (Vitest + React Testing Library) | Form validation & role-based UI |
| **Frontend Production Build** | `cd client && npm run build` | **Passed** (Vite `dist/` bundle) | Type/syntax & module bundling |

---

## 2. Module-by-Module Test Case Matrix

| Module (PDF Sec. 5) | Test Case | Expected Outcome | Status |
|---|---|---|---|
| **Authentication** | Register student by default & hash password | `201 Created`, password hashed in DB, JWT returned | **PASS** |
| **Authentication** | Prevent public privilege escalation to `admin` without secret | `403 Forbidden` | **PASS** |
| **Authentication** | Register `admin` with valid `adminSecret` | `201 Created`, `role: "admin"` | **PASS** |
| **Authentication** | Reject duplicate email registration | `409 Conflict` | **PASS** |
| **Authentication** | Login with valid credentials / reject invalid password | `200 OK` with JWT / `401 Unauthorized` | **PASS** |
| **Authorization** | Block unauthenticated API requests | `401 Unauthorized` | **PASS** |
| **Authorization** | Block `student` role from Admin course & dashboard endpoints | `403 Forbidden` | **PASS** |
| **Course Management** | Admin creates active and disabled courses | `201 Created` | **PASS** |
| **Course Management** | Students see only active courses; Admins see all courses | Filtered list by role (`200 OK`) | **PASS** |
| **Course Management** | Admin updates course details and toggles `active`/`disabled` status | `200 OK` with updated course | **PASS** |
| **Course Management** | Admin deletes course & cascades cleanup | `200 OK`, zero orphaned enrollments/tests/attempts | **PASS** |
| **Enrollment** | Student enrolls in active course & duplicate enrollment blocked | `201 Created` then `409 Conflict` | **PASS** |
| **Enrollment** | Prevent enrolling in disabled course | `400 Bad Request` | **PASS** |
| **Enrollment** | Admin views enrolled students for a course | `200 OK` with student list | **PASS** |
| **Test Management** | Admin creates online test with MCQs, options & correct answer | `201 Created` | **PASS** |
| **Test Management** | Block non-enrolled students from viewing or taking a test | `403 Forbidden` | **PASS** |
| **Test Management** | Strip `correctOptionIndex` from student-facing test response | `correctOptionIndex` is `undefined` | **PASS** |
| **Test Submission** | Calculate score on backend, deduplicate `questionId`s, handle `null` answers | `201 Created`, exact score `1/2` (`50%`) | **PASS** |
| **Test Submission** | Prevent submitting the same test multiple times | `409 Conflict` | **PASS** |
| **Test Submission** | Prevent student from viewing another student's attempt result | `403 Forbidden` | **PASS** |
| **Test Submission** | Return student test history & course learning progress | `200 OK`, `100%` progress for 1/1 test | **PASS** |
| **Security & Error Handling** | Admin dashboard stats, invalid MongoId (`400`), unknown route (`404`) | Accurate stats, `400` & `404` JSON errors | **PASS** |
| **Frontend Validation** | Login empty-field validation & Register Admin Secret toggle | Validation errors shown; secret field toggled by role | **PASS** |

