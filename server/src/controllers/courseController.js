const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const AppError = require('../utils/AppError');

/**
 * GET /api/courses
 * Admin: all courses with enrollment & test counts.
 * Student: active courses only, annotated with isEnrolled.
 */
const getCourses = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const filter = isAdmin ? {} : { status: 'active' };

    const courses = await Course.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email')
      .lean();

    const courseIds = courses.map((c) => c._id);

    const [enrollmentCounts, testCounts, myEnrollments] = await Promise.all([
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Test.aggregate([
        { $match: { course: { $in: courseIds }, ...(isAdmin ? {} : { isActive: true }) } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      isAdmin
        ? []
        : Enrollment.find({ student: req.user._id, course: { $in: courseIds } })
            .select('course')
            .lean(),
    ]);

    const enrollMap = new Map(enrollmentCounts.map((e) => [String(e._id), e.count]));
    const testMap = new Map(testCounts.map((t) => [String(t._id), t.count]));
    const mySet = new Set(myEnrollments.map((e) => String(e.course)));

    const enriched = courses.map((course) => ({
      ...course,
      enrollmentCount: enrollMap.get(String(course._id)) || 0,
      testCount: testMap.get(String(course._id)) || 0,
      ...(isAdmin ? {} : { isEnrolled: mySet.has(String(course._id)) }),
    }));

    res.status(200).json({
      success: true,
      courses: enriched,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/courses/:id
 */
const getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('createdBy', 'name email')
      .lean();

    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    const isAdmin = req.user.role === 'admin';
    let isEnrolled = false;

    if (!isAdmin) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: course._id,
      }).lean();
      isEnrolled = Boolean(enrollment);

      if (course.status !== 'active' && !isEnrolled) {
        return next(new AppError('This course is currently unavailable.', 404));
      }
    }

    const enrollmentCount = await Enrollment.countDocuments({ course: course._id });

    res.status(200).json({
      success: true,
      course: {
        ...course,
        enrollmentCount,
        ...(isAdmin ? {} : { isEnrolled }),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/courses (Admin)
 */
const createCourse = async (req, res, next) => {
  try {
    const { title, description, thumbnail, status } = req.body;
    const courseData = {
      title,
      description,
      status: status || 'active',
      createdBy: req.user._id,
    };
    if (thumbnail) {
      courseData.thumbnail = thumbnail;
    }

    const course = await Course.create(courseData);

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      course,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/courses/:id (Admin)
 */
const updateCourse = async (req, res, next) => {
  try {
    const { title, description, thumbnail, status } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (thumbnail !== undefined) {
      course.thumbnail = thumbnail || Course.schema.path('thumbnail').defaultValue;
    }
    if (status !== undefined) course.status = status;

    await course.save();

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      course,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/courses/:id/status (Admin)
 */
const updateCourseStatus = async (req, res, next) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    res.status(200).json({
      success: true,
      message: `Course ${course.status === 'active' ? 'enabled' : 'disabled'} successfully`,
      course,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/courses/:id (Admin)
 * Cascades deletion to enrollments, tests, and test attempts to maintain data consistency.
 */
const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    await Promise.all([
      TestAttempt.deleteMany({ course: course._id }),
      Test.deleteMany({ course: course._id }),
      Enrollment.deleteMany({ course: course._id }),
      course.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: 'Course and associated records deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/courses/:id/students (Admin)
 */
const getEnrolledStudents = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).select('_id title status').lean();
    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    const enrollments = await Enrollment.find({ course: course._id })
      .sort({ enrolledAt: -1 })
      .populate('student', 'name email createdAt')
      .lean();

    const students = enrollments
      .filter((e) => e.student)
      .map((e) => ({
        enrollmentId: e._id,
        enrolledAt: e.enrolledAt,
        id: e.student._id,
        name: e.student.name,
        email: e.student.email,
      }));

    res.status(200).json({
      success: true,
      course,
      students,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
  getEnrolledStudents,
};
