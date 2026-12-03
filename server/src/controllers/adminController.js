const User = require('../models/User');
const Course = require('../models/Course');
const Test = require('../models/Test');
const Enrollment = require('../models/Enrollment');
const TestAttempt = require('../models/TestAttempt');

/**
 * GET /api/admin/dashboard (Admin)
 * Returns aggregate counts, recent student enrollments, and recent test submissions.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalCourses,
      totalTests,
      totalAttempts,
      recentEnrollments,
      recentSubmissions,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Course.countDocuments(),
      Test.countDocuments(),
      TestAttempt.countDocuments(),
      Enrollment.find()
        .sort({ enrolledAt: -1 })
        .limit(8)
        .populate('student', 'name email')
        .populate('course', 'title')
        .lean(),
      TestAttempt.find()
        .sort({ submittedAt: -1 })
        .limit(8)
        .populate('student', 'name email')
        .populate('course', 'title')
        .populate('test', 'title')
        .select('-answers')
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalCourses,
        totalTests,
        totalAttempts,
      },
      recentEnrollments: recentEnrollments.filter((e) => e.student && e.course),
      recentSubmissions: recentSubmissions.filter((s) => s.student && s.course && s.test),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats };
