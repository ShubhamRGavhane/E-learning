const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_for_jest';
process.env.JWT_EXPIRES_IN = '1d';
process.env.ADMIN_REGISTER_SECRET = 'test_admin_secret';

const app = require('../src/app');
const User = require('../src/models/User');
const Course = require('../src/models/Course');
const Enrollment = require('../src/models/Enrollment');
const Test = require('../src/models/Test');
const TestAttempt = require('../src/models/TestAttempt');

let mongoServer;
let adminToken;
let studentToken;
let secondStudentToken;
let activeCourseId;
let disabledCourseId;
let activeTestId;
let questionIds = [];
let attemptId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe('1. Authentication Module', () => {
  it('registers a student by default and hashes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: 'student1@test.com',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('student');
    studentToken = res.body.token;

    const dbUser = await User.findOne({ email: 'student1@test.com' }).select('+password');
    expect(dbUser.password).not.toBe('Password123!');
  });

  it('prevents public privilege escalation to admin without secret', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: 'hacker@test.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('registers an admin when valid adminSecret is provided', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'admin',
      adminSecret: 'test_admin_secret',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.role).toBe('admin');
    adminToken = res.body.token;
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Student Duplicate',
      email: 'student1@test.com',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    const valid = await request(app).post('/api/auth/login').send({
      email: 'student1@test.com',
      password: 'Password123!',
    });
    expect(valid.statusCode).toBe(200);
    expect(valid.body.token).toBeDefined();

    const invalid = await request(app).post('/api/auth/login').send({
      email: 'student1@test.com',
      password: 'WrongPassword',
    });
    expect(invalid.statusCode).toBe(401);

    const s2 = await request(app).post('/api/auth/register').send({
      name: 'Student Two',
      email: 'student2@test.com',
      password: 'Password123!',
    });
    secondStudentToken = s2.body.token;
  });
});

describe('2. Authorization & Security Module', () => {
  it('blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/courses');
    expect(res.statusCode).toBe(401);
  });

  it('blocks student from admin endpoints with 403', async () => {
    const createCourseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Unauthorized', description: 'Should fail' });
    expect(createCourseRes.statusCode).toBe(403);

    const dashboardRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dashboardRes.statusCode).toBe(403);
  });
});

describe('3. Course Management Module', () => {
  it('allows admin to create active and disabled courses', async () => {
    const res1 = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'React Mastery',
        description: 'Learn React hooks, routing, and state management.',
        status: 'active',
      });
    expect(res1.statusCode).toBe(201);
    activeCourseId = res1.body.course._id;

    const res2 = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Hidden Course',
        description: 'Currently disabled.',
        status: 'disabled',
      });
    expect(res2.statusCode).toBe(201);
    disabledCourseId = res2.body.course._id;
  });

  it('shows only active courses to students and all courses to admin', async () => {
    const studentRes = await request(app)
      .get('/api/courses')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentRes.statusCode).toBe(200);
    expect(studentRes.body.courses.length).toBe(1);
    expect(studentRes.body.courses[0]._id).toBe(activeCourseId);

    const adminRes = await request(app)
      .get('/api/courses')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.courses.length).toBe(2);
  });

  it('allows admin to update and toggle course status', async () => {
    const updateRes = await request(app)
      .put(`/api/courses/${activeCourseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'React & MERN Mastery',
        description: 'Updated description for MERN.',
      });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.course.title).toBe('React & MERN Mastery');

    const toggleRes = await request(app)
      .patch(`/api/courses/${disabledCourseId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'active' });
    expect(toggleRes.statusCode).toBe(200);
    expect(toggleRes.body.course.status).toBe('active');

    await request(app)
      .patch(`/api/courses/${disabledCourseId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'disabled' });
  });
});

describe('4. Enrollment Module', () => {
  it('allows student to enroll in an active course and prevents duplicates', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: activeCourseId });
    expect(res.statusCode).toBe(201);

    const dup = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: activeCourseId });
    expect(dup.statusCode).toBe(409);
  });

  it('prevents enrolling in a disabled course', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: disabledCourseId });
    expect(res.statusCode).toBe(400);
  });

  it('allows admin to view enrolled students for a course', async () => {
    const res = await request(app)
      .get(`/api/courses/${activeCourseId}/students`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.students.length).toBe(1);
    expect(res.body.students[0].email).toBe('student1@test.com');
  });
});

describe('5. Test Management & Business Rules Module', () => {
  it('allows admin to create an online test with MCQs', async () => {
    const res = await request(app)
      .post('/api/tests')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        courseId: activeCourseId,
        title: 'Midterm Assessment',
        description: '2-question test',
        durationMinutes: 10,
        isActive: true,
        questions: [
          {
            questionText: 'What is 2 + 2?',
            options: ['3', '4', '5'],
            correctOptionIndex: 1,
          },
          {
            questionText: 'Which hook manages state in React?',
            options: ['useEffect', 'useState', 'useRef'],
            correctOptionIndex: 1,
          },
        ],
      });

    expect(res.statusCode).toBe(201);
    activeTestId = res.body.test._id;
    questionIds = res.body.test.questions.map((q) => q._id);
  });

  it('blocks non-enrolled students from viewing or taking the test', async () => {
    const res = await request(app)
      .get(`/api/tests/${activeTestId}`)
      .set('Authorization', `Bearer ${secondStudentToken}`);
    expect(res.statusCode).toBe(403);
  });

  it('does NOT expose correctOptionIndex to enrolled students before submission', async () => {
    const res = await request(app)
      .get(`/api/tests/${activeTestId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.test.questions.length).toBe(2);
    for (const q of res.body.test.questions) {
      expect(q.correctOptionIndex).toBeUndefined();
    }
  });
});

describe('6. Test Submission & Score Calculation Module', () => {
  it('calculates score securely on backend, deduplicates questionIds, and handles unanswered questions', async () => {
    // Submit Q1 twice (should not double-count!) and leave Q2 unanswered (null)
    const res = await request(app)
      .post(`/api/tests/${activeTestId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          { questionId: questionIds[0], selectedOptionIndex: 1 },
          { questionId: questionIds[0], selectedOptionIndex: 1 },
          { questionId: questionIds[1], selectedOptionIndex: null },
        ],
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.attempt.score).toBe(1);
    expect(res.body.attempt.totalQuestions).toBe(2);
    expect(res.body.attempt.percentage).toBe(50);
    attemptId = res.body.attempt._id;
  });

  it('prevents submitting the same test multiple times', async () => {
    const res = await request(app)
      .post(`/api/tests/${activeTestId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          { questionId: questionIds[0], selectedOptionIndex: 1 },
          { questionId: questionIds[1], selectedOptionIndex: 1 },
        ],
      });

    expect(res.statusCode).toBe(409);
  });

  it('prevents another student from viewing someone else’s attempt result', async () => {
    const res = await request(app)
      .get(`/api/tests/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${secondStudentToken}`);
    expect(res.statusCode).toBe(403);
  });

  it('returns student test history and learning progress', async () => {
    const historyRes = await request(app)
      .get('/api/tests/attempts/my')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.body.attempts.length).toBe(1);

    const progressRes = await request(app)
      .get('/api/enrollments/my-courses')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(progressRes.statusCode).toBe(200);
    expect(progressRes.body.courses[0].progress.completedTests).toBe(1);
    expect(progressRes.body.courses[0].progress.progressPercentage).toBe(100);
  });
});

describe('7. Admin Dashboard & Error Handling Module', () => {
  it('returns accurate admin dashboard statistics', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.stats.totalStudents).toBe(2);
    expect(res.body.stats.totalCourses).toBe(2);
    expect(res.body.stats.totalTests).toBe(1);
    expect(res.body.stats.totalAttempts).toBe(1);
    expect(res.body.recentEnrollments.length).toBe(1);
    expect(res.body.recentSubmissions.length).toBe(1);
  });

  it('handles invalid MongoId and unknown routes with 400 and 404', async () => {
    const badId = await request(app)
      .get('/api/courses/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badId.statusCode).toBe(400);

    const notFound = await request(app).get('/api/nonexistent');
    expect(notFound.statusCode).toBe(404);
  });

  it('cascades course deletion cleanly without leaving orphaned records', async () => {
    const delRes = await request(app)
      .delete(`/api/courses/${activeCourseId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.statusCode).toBe(200);

    const [courses, enrollments, tests, attempts] = await Promise.all([
      Course.countDocuments({ _id: activeCourseId }),
      Enrollment.countDocuments({ course: activeCourseId }),
      Test.countDocuments({ course: activeCourseId }),
      TestAttempt.countDocuments({ course: activeCourseId }),
    ]);
    expect(courses).toBe(0);
    expect(enrollments).toBe(0);
    expect(tests).toBe(0);
    expect(attempts).toBe(0);
  });
});
