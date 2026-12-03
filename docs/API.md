# REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication Header:** `Authorization: Bearer <JWT_TOKEN>`

All error responses follow a centralized format:
```json
{
  "success": false,
  "message": "Error description",
  "errors": [{ "field": "email", "message": "Valid email is required" }]
}
```

---

## 1. Authentication

### `POST /auth/register`
Registers a new user. Public registration creates a `student` account; registering as `admin` requires `adminSecret` matching `ADMIN_REGISTER_SECRET`.
- **Body:** `{ "name": "Aarav", "email": "aarav@example.com", "password": "Password123!" }`
- **Response (`201`):** `{ "success": true, "token": "...", "user": { "id", "name", "email", "role" } }`

### `POST /auth/login`
- **Body:** `{ "email": "aarav@example.com", "password": "Password123!" }`
- **Response (`200`):** `{ "success": true, "token": "...", "user": { "id", "name", "email", "role" } }`

### `GET /auth/me` *(Protected)*
- **Response (`200`):** `{ "success": true, "user": { "id", "name", "email", "role" } }`

---

## 2. Admin Dashboard

### `GET /admin/dashboard` *(Admin)*
- **Response (`200`):**
```json
{
  "success": true,
  "stats": {
    "totalStudents": 2,
    "totalCourses": 3,
    "totalTests": 2,
    "totalAttempts": 1
  },
  "recentEnrollments": [],
  "recentSubmissions": []
}
```

---

## 3. Courses

### `GET /courses` *(Protected)*
Returns all courses for Admins, and only `status: "active"` courses (with `isEnrolled`) for Students.

### `POST /courses` *(Admin)*
- **Body:** `{ "title": "MERN Stack", "description": "...", "thumbnail": "https://...", "status": "active" }`
- **Response (`201`):** `{ "success": true, "course": { ... } }`

### `PUT /courses/:id` *(Admin)*
Updates course fields.

### `PATCH /courses/:id/status` *(Admin)*
- **Body:** `{ "status": "disabled" }`

### `DELETE /courses/:id` *(Admin)*
Deletes the course and cascades cleanup to related enrollments, tests, and test attempts.

### `GET /courses/:id/students` *(Admin)*
Returns enrolled students (`enrollmentId`, `enrolledAt`, `id`, `name`, `email`).

---

## 4. Enrollments *(Student)*

### `POST /enrollments`
- **Body:** `{ "courseId": "<courseId>" }`
- **Errors:** `400` if course is disabled, `409` if already enrolled.

### `GET /enrollments/my-courses`
Returns enrolled courses with `progress: { completedTests, totalTests, progressPercentage, averageScore }`.

---

## 5. Online Tests

### `POST /tests` *(Admin)*
- **Body:**
```json
{
  "courseId": "<courseId>",
  "title": "MERN Quiz",
  "description": "Quiz description",
  "durationMinutes": 15,
  "isActive": true,
  "questions": [
    {
      "questionText": "Question 1?",
      "options": ["Option A", "Option B"],
      "correctOptionIndex": 0
    }
  ]
}
```

### `GET /tests/course/:courseId` *(Protected)*
Students must be enrolled (`403` otherwise) and receive only active tests without `correctOptionIndex`.

### `GET /tests/:id` *(Protected)*
Students must be enrolled, test must be active, and student must not have already submitted (`409`). `correctOptionIndex` is stripped from all questions.

### `POST /tests/:id/submit` *(Student)*
- **Body:** `{ "answers": [{ "questionId": "<id>", "selectedOptionIndex": 1 }] }`
- **Behavior:** Deduplicates `questionId`s, grades strictly on the backend, persists an immutable snapshot of questions/answers, and rejects repeat attempts (`409`).

### `GET /tests/attempts/my` *(Student)*
Returns student's test history.

### `GET /tests/attempts/:attemptId` *(Owner or Admin)*
Returns full graded attempt breakdown.
