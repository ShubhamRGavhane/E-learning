# Harvee Designs – E-Learning Platform (MERN Stack)

A full-stack E-Learning web application built with **MongoDB, Express.js, React.js, and Node.js** supporting **Admin** and **Student** roles, course management, student enrollment & progress tracking, and a secure online MCQ test module.

---

## 1. Project Overview

The platform provides two role-protected experiences:
- **Admin:** View platform statistics and recent activity, create/edit/delete courses, enable/disable courses, inspect enrolled students per course, and build/manage timed multiple-choice online tests.
- **Student:** Browse active courses, enroll (with duplicate prevention), track learning progress per course, attend timed online tests (without access to correct answers before submission), submit answers for backend-calculated scoring, and review test history and detailed results.

---

## 2. Technology Stack

- **Frontend:** React.js 18, Vite 6, React Router v7, Axios, HTML5, CSS3
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`
- **Database:** MongoDB
- **Testing:** Jest, Supertest, `mongodb-memory-server` (backend), Vitest, React Testing Library (frontend), Postman

---

## 3. Prerequisites

- **Node.js** `>= 18.x` (verified on `v22.18.0`)
- **npm** `>= 9.x` (verified on `10.9.3`)
- **MongoDB** (local MongoDB Community Server running on `127.0.0.1:27017` or a MongoDB Atlas connection URI)
- **Git**

---

## 4. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd E-learning

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

---

## 5. Environment Variable Configuration

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and configure:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/elearning_platform
JWT_SECRET=replace_with_a_strong_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_REGISTER_SECRET=harvee_admin_secret_2026
NODE_ENV=development
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 6. Database Setup

1. Ensure MongoDB is running locally (`MongoDB` service) or update `MONGO_URI` in `server/.env` to your MongoDB Atlas URI.
2. Seed sample users, courses, enrollments, and online tests:

```bash
cd server
npm run seed
```

**Seeded Demo Credentials:**
- **Admin:** `admin@harvee.com` / `Password123!`
- **Student:** `student@harvee.com` / `Password123!`

---

## 7. Backend Execution Commands

```bash
cd server

# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```
The backend API runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

---

## 8. Frontend Execution Commands

```bash
cd client

# Development server
npm run dev

# Production build
npm run build
```
The frontend runs at `http://localhost:5173`.

---

## 9. API Endpoint Details

See [docs/API.md](docs/API.md) for full request/response schemas and [postman/E-Learning.postman_collection.json](postman/E-Learning.postman_collection.json) for the importable Postman collection.

| Module | Method & Endpoint | Access | Description |
|---|---|---|---|
| Auth | `POST /api/auth/register` | Public | Register user (`student` by default; `admin` requires `adminSecret`) |
| Auth | `POST /api/auth/login` | Public | Authenticate user & return JWT |
| Auth | `GET /api/auth/me` | Protected | Get current user profile |
| Admin | `GET /api/admin/dashboard` | Admin | Platform counts, recent enrollments & submissions |
| Courses | `GET /api/courses` | Protected | List courses (Admin: all; Student: active only) |
| Courses | `GET /api/courses/:id` | Protected | Get course details |
| Courses | `POST /api/courses` | Admin | Create course |
| Courses | `PUT /api/courses/:id` | Admin | Update course |
| Courses | `PATCH /api/courses/:id/status` | Admin | Enable or disable course |
| Courses | `DELETE /api/courses/:id` | Admin | Delete course & cascade related records |
| Courses | `GET /api/courses/:id/students` | Admin | View enrolled students for a course |
| Enrollments | `POST /api/enrollments` | Student | Enroll in active course (duplicate prevented) |
| Enrollments | `GET /api/enrollments/my-courses` | Student | Enrolled courses & learning progress |
| Tests | `POST /api/tests` | Admin | Create test with MCQs & correct answer |
| Tests | `PUT /api/tests/:id` | Admin | Update test & questions |
| Tests | `PATCH /api/tests/:id/status` | Admin | Activate or deactivate test |
| Tests | `DELETE /api/tests/:id` | Admin | Delete test & attempts |
| Tests | `GET /api/tests/course/:courseId` | Protected | List tests for a course (enrollment checked for students) |
| Tests | `GET /api/tests/:id` | Protected | Get test (students do NOT receive `correctOptionIndex`) |
| Tests | `POST /api/tests/:id/submit` | Student | Submit answers; backend grades & prevents re-submission |
| Tests | `GET /api/tests/attempts/my` | Student | View student test history |
| Tests | `GET /api/tests/attempts/:attemptId` | Owner/Admin | View detailed attempt result |

---

## 10. Testing Instructions

### Backend Automated Suite (Jest + Supertest)
```bash
cd server
npm test
```
Covers Authentication, Authorization, Course Management, Enrollment, Test Management, Test Submission & Scoring, Security, and Error Handling (**23/23 tests passing**).

### Frontend Component Tests (Vitest + React Testing Library)
```bash
cd client
npm test
```
Covers form validation and role-based registration UI (**2/2 tests passing**). See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) for the full test matrix.

---

## 11. Application Screenshots

Full gallery available in [docs/screenshots/README.md](docs/screenshots/README.md).

### Authentication
| Login | Register |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Admin Flow
| Admin Dashboard | Manage Courses |
|---|---|
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Manage Courses](docs/screenshots/admin-courses.png) |

| Enrolled Students | Manage Tests | Create Test |
|---|---|---|
| ![Course Students](docs/screenshots/admin-course-students.png) | ![Course Tests](docs/screenshots/admin-course-tests.png) | ![Create Test](docs/screenshots/admin-create-test.png) |

### Student Flow
| Student Dashboard | Browse Courses | Course Details |
|---|---|---|
| ![Student Dashboard](docs/screenshots/student-dashboard.png) | ![Browse Courses](docs/screenshots/student-courses.png) | ![Course Details](docs/screenshots/student-course-page.png) |

| Online Test Runner | Test History |
|---|---|
| ![Take Test](docs/screenshots/student-test-page.png) | ![Test History](docs/screenshots/student-test-history.png) |
