require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');

const seedData = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    await Promise.all([
      TestAttempt.deleteMany({}),
      Test.deleteMany({}),
      Enrollment.deleteMany({}),
      Course.deleteMany({}),
      User.deleteMany({}),
    ]);

    const admin = await User.create({
      name: 'Harvee Admin',
      email: 'admin@harvee.com',
      password: 'Password123!',
      role: 'admin',
    });

    const student1 = await User.create({
      name: 'Aarav Sharma',
      email: 'student@harvee.com',
      password: 'Password123!',
      role: 'student',
    });

    const student2 = await User.create({
      name: 'Priya Patel',
      email: 'priya@harvee.com',
      password: 'Password123!',
      role: 'student',
    });

    const [course1, course2, course3] = await Course.create([
      {
        title: 'Full Stack MERN Development',
        description: 'Master MongoDB, Express.js, React.js, and Node.js by building production-grade REST APIs and modern SPAs.',
        thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=800&q=80',
        status: 'active',
        createdBy: admin._id,
      },
      {
        title: 'JavaScript ES6+ & Async Patterns',
        description: 'Deep dive into closures, promises, async/await, event loop internals, and clean functional programming.',
        thumbnail: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=800&q=80',
        status: 'active',
        createdBy: admin._id,
      },
      {
        title: 'Database Architecture (Draft)',
        description: 'Schema modeling, indexing, aggregation pipelines, and query optimization for high-throughput apps.',
        thumbnail: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=800&q=80',
        status: 'disabled',
        createdBy: admin._id,
      },
    ]);

    await Enrollment.create([
      { student: student1._id, course: course1._id },
      { student: student2._id, course: course1._id },
    ]);

    await Test.create([
      {
        course: course1._id,
        title: 'MERN Fundamentals Quiz',
        description: 'Assess your understanding of REST APIs, JWT authentication, and React state management.',
        durationMinutes: 15,
        isActive: true,
        createdBy: admin._id,
        questions: [
          {
            questionText: 'Which HTTP status code indicates a resource was successfully created?',
            options: ['200 OK', '201 Created', '204 No Content', '400 Bad Request'],
            correctOptionIndex: 1,
          },
          {
            questionText: 'Where should JWT secret keys be stored in a Node.js backend?',
            options: ['Inside frontend localStorage', 'Hardcoded in app.js', 'Environment variables (.env)', 'In package.json'],
            correctOptionIndex: 2,
          },
          {
            questionText: 'Which Mongoose method prevents duplicate student-course enrollments at the database level?',
            options: ['Virtual fields', 'Compound unique index', 'Pre-validate hook only', 'Populate'],
            correctOptionIndex: 1,
          },
        ],
      },
      {
        course: course2._id,
        title: 'ES6+ & Promises Assessment',
        description: 'Test your knowledge of modern JavaScript syntax and asynchronous execution.',
        durationMinutes: 10,
        isActive: true,
        createdBy: admin._id,
        questions: [
          {
            questionText: 'What does Promise.all() do if one of the input promises rejects?',
            options: ['Resolves with partial results', 'Immediately rejects with that error', 'Retries the failed promise', 'Ignores the rejection'],
            correctOptionIndex: 1,
          },
          {
            questionText: 'Which keyword creates a block-scoped variable that cannot be reassigned?',
            options: ['var', 'let', 'const', 'static'],
            correctOptionIndex: 2,
          },
        ],
      },
    ]);

    console.log('Seed completed successfully:');
    console.log('  Admin:   admin@harvee.com / Password123!');
    console.log('  Student: student@harvee.com / Password123!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
};

seedData();
