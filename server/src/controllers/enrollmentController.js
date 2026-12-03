const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const AppError = require('../utils/AppError');

/**
 * POST /api/enrollments (Student)
 */
const enrollInCourse = async (req, res, next) => {
  try {
    const { courseId } = req.body;

    const course = await Course.findById(courseId).lean();
    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    if (course.status !== 'active') {
      return next(new AppError('Cannot enroll in a disabled course.', 400));
    }

    const existing = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
    }).lean();

    if (existing) {
      return next(new AppError('You are already enrolled in this course.', 409));
    }

    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: courseId,
    });

    res.status(201).json({
      success: true,
      message: 'Enrolled in course successfully',
      enrollment,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/enrollments/my-courses (Student)
 * Returns enrolled courses along with basic learning progress (tests completed, total active tests, avg score).
 */
const getMyCourses = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .sort({ enrolledAt: -1 })
      .populate('course')
      .lean();

    const validEnrollments = enrollments.filter((e) => e.course);
    const courseIds = validEnrollments.map((e) => e.course._id);

    const [activeTests, attempts] = await Promise.all([
      Test.find({ course: { $in: courseIds }, isActive: true })
        .select('_id course')
        .lean(),
      TestAttempt.find({ student: req.user._id, course: { $in: courseIds } })
        .select('course test percentage score totalQuestions')
        .lean(),
    ]);

    const testsByCourse = new Map();
    for (const t of activeTests) {
      const key = String(t.course);
      if (!testsByCourse.has(key)) testsByCourse.set(key, []);
      testsByCourse.get(key).push(String(t._id));
    }

    const attemptsByCourse = new Map();
    for (const a of attempts) {
      const key = String(a.course);
      if (!attemptsByCourse.has(key)) attemptsByCourse.set(key, []);
      attemptsByCourse.get(key).push(a);
    }

    const courses = validEnrollments.map((enrollment) => {
      const course = enrollment.course;
      const cid = String(course._id);
      const totalTests = (testsByCourse.get(cid) || []).length;
      const courseAttempts = attemptsByCourse.get(cid) || [];
      const completedTests = courseAttempts.length;
      const progressPercentage =
        totalTests > 0
          ? Math.min(100, Math.round((completedTests / totalTests) * 100))
          : 0;
      const averageScore =
        completedTests > 0
          ? Math.round(
              courseAttempts.reduce((sum, a) => sum + a.percentage, 0) / completedTests
            )
          : null;

      return {
        enrollmentId: enrollment._id,
        enrolledAt: enrollment.enrolledAt,
        course,
        progress: {
          completedTests,
          totalTests,
          progressPercentage,
          averageScore,
        },
      };
    });

    res.status(200).json({
      success: true,
      courses,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { enrollInCourse, getMyCourses };
