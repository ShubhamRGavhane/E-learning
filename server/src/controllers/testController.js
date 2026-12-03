const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Test = require('../models/Test');
const TestAttempt = require('../models/TestAttempt');
const AppError = require('../utils/AppError');

/**
 * Strip correctOptionIndex from test questions before sending to students.
 */
const sanitizeTestForStudent = (testDoc) => ({
  _id: testDoc._id,
  course: testDoc.course,
  title: testDoc.title,
  description: testDoc.description,
  durationMinutes: testDoc.durationMinutes,
  isActive: testDoc.isActive,
  questionCount: testDoc.questions.length,
  questions: testDoc.questions.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
  })),
  createdAt: testDoc.createdAt,
  updatedAt: testDoc.updatedAt,
});

/**
 * POST /api/tests (Admin)
 */
const createTest = async (req, res, next) => {
  try {
    const { courseId, title, description, durationMinutes, isActive, questions } = req.body;

    const course = await Course.findById(courseId).lean();
    if (!course) {
      return next(new AppError('Associated course not found.', 404));
    }

    const test = await Test.create({
      course: courseId,
      title,
      description: description || '',
      durationMinutes: Number(durationMinutes),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      questions,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Test created successfully',
      test,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/tests/:id (Admin)
 */
const updateTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return next(new AppError('Test not found.', 404));
    }

    const { title, description, durationMinutes, isActive, questions } = req.body;
    if (title !== undefined) test.title = title;
    if (description !== undefined) test.description = description;
    if (durationMinutes !== undefined) test.durationMinutes = Number(durationMinutes);
    if (isActive !== undefined) test.isActive = Boolean(isActive);
    if (questions !== undefined) test.questions = questions;

    await test.save();

    res.status(200).json({
      success: true,
      message: 'Test updated successfully',
      test,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/tests/:id/status (Admin)
 */
const updateTestStatus = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return next(new AppError('Test not found.', 404));
    }

    test.isActive = Boolean(req.body.isActive);
    await test.save();

    res.status(200).json({
      success: true,
      message: `Test ${test.isActive ? 'activated' : 'deactivated'} successfully`,
      test,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/tests/:id (Admin)
 */
const deleteTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return next(new AppError('Test not found.', 404));
    }

    await Promise.all([
      TestAttempt.deleteMany({ test: test._id }),
      test.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: 'Test and associated attempts deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tests/course/:courseId
 * Admin: all tests for course with questions & answers.
 * Student: must be enrolled; returns active tests WITHOUT correctOptionIndex, plus attempt status.
 */
const getTestsByCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId).select('_id title status').lean();
    if (!course) {
      return next(new AppError('Course not found.', 404));
    }

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: courseId,
      }).lean();

      if (!enrollment) {
        return next(new AppError('You must enroll in this course to view its tests.', 403));
      }
    }

    const filter = isAdmin ? { course: courseId } : { course: courseId, isActive: true };
    const tests = await Test.find(filter).sort({ createdAt: -1 }).lean();

    if (isAdmin) {
      return res.status(200).json({
        success: true,
        course,
        tests,
      });
    }

    const testIds = tests.map((t) => t._id);
    const attempts = await TestAttempt.find({
      student: req.user._id,
      test: { $in: testIds },
    })
      .select('_id test score totalQuestions percentage submittedAt')
      .lean();

    const attemptMap = new Map(attempts.map((a) => [String(a.test), a]));

    const studentTests = tests.map((t) => {
      const attempt = attemptMap.get(String(t._id)) || null;
      return {
        _id: t._id,
        course: t.course,
        title: t.title,
        description: t.description,
        durationMinutes: t.durationMinutes,
        isActive: t.isActive,
        questionCount: t.questions.length,
        hasAttempted: Boolean(attempt),
        attempt,
        createdAt: t.createdAt,
      };
    });

    res.status(200).json({
      success: true,
      course,
      tests: studentTests,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tests/:id
 * Admin: full test with correct answers.
 * Student: must be enrolled, test must be active, not already submitted, and correctOptionIndex stripped.
 */
const getTestById = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id).populate('course', 'title status').lean();
    if (!test) {
      return next(new AppError('Test not found.', 404));
    }

    if (req.user.role === 'admin') {
      return res.status(200).json({
        success: true,
        test,
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: test.course._id || test.course,
    }).lean();

    if (!enrollment) {
      return next(new AppError('You must be enrolled in this course to attend this test.', 403));
    }

    if (!test.isActive) {
      return next(new AppError('This test is currently inactive.', 403));
    }

    const existingAttempt = await TestAttempt.findOne({
      student: req.user._id,
      test: test._id,
    }).lean();

    if (existingAttempt) {
      return next(new AppError('You have already submitted this test.', 409));
    }

    res.status(200).json({
      success: true,
      test: sanitizeTestForStudent(test),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/tests/:id/submit (Student)
 * Enforces enrollment, single submission, deduplicates answers, and calculates score on backend.
 */
const submitTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id).lean();
    if (!test) {
      return next(new AppError('Test not found.', 404));
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: test.course,
    }).lean();

    if (!enrollment) {
      return next(new AppError('Only enrolled students can submit tests for this course.', 403));
    }

    if (!test.isActive) {
      return next(new AppError('This test is currently inactive and cannot be submitted.', 403));
    }

    const existingAttempt = await TestAttempt.findOne({
      student: req.user._id,
      test: test._id,
    }).lean();

    if (existingAttempt) {
      return next(new AppError('You have already submitted this test.', 409));
    }

    // Deduplicate answers by questionId so duplicate payload entries cannot inflate score
    const submittedMap = new Map();
    for (const item of req.body.answers || []) {
      const qid = String(item.questionId);
      if (!submittedMap.has(qid)) {
        submittedMap.set(qid, item.selectedOptionIndex ?? null);
      }
    }

    let score = 0;
    const gradedAnswers = test.questions.map((question) => {
      const qid = String(question._id);
      const rawSelected = submittedMap.has(qid) ? submittedMap.get(qid) : null;
      const selectedOptionIndex =
        Number.isInteger(rawSelected) &&
        rawSelected >= 0 &&
        rawSelected < question.options.length
          ? rawSelected
          : null;

      const isCorrect =
        selectedOptionIndex !== null &&
        selectedOptionIndex === question.correctOptionIndex;

      if (isCorrect) score += 1;

      return {
        questionId: question._id,
        questionText: question.questionText,
        options: question.options,
        correctOptionIndex: question.correctOptionIndex,
        selectedOptionIndex,
        isCorrect,
      };
    });

    const totalQuestions = test.questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = await TestAttempt.create({
      student: req.user._id,
      test: test._id,
      course: test.course,
      answers: gradedAnswers,
      score,
      totalQuestions,
      percentage,
    });

    res.status(201).json({
      success: true,
      message: 'Test submitted successfully',
      attempt,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tests/attempts/my (Student)
 */
const getMyAttempts = async (req, res, next) => {
  try {
    const attempts = await TestAttempt.find({ student: req.user._id })
      .sort({ submittedAt: -1 })
      .populate('test', 'title durationMinutes')
      .populate('course', 'title')
      .select('-answers')
      .lean();

    res.status(200).json({
      success: true,
      attempts,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tests/attempts/:attemptId (Student owner or Admin)
 */
const getAttemptById = async (req, res, next) => {
  try {
    const attempt = await TestAttempt.findById(req.params.attemptId)
      .populate('test', 'title description durationMinutes')
      .populate('course', 'title')
      .populate('student', 'name email')
      .lean();

    if (!attempt) {
      return next(new AppError('Test attempt not found.', 404));
    }

    const isOwner = String(attempt.student?._id || attempt.student) === String(req.user._id);
    if (req.user.role !== 'admin' && !isOwner) {
      return next(new AppError('Access denied. You can only view your own test results.', 403));
    }

    res.status(200).json({
      success: true,
      attempt,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTest,
  updateTest,
  updateTestStatus,
  deleteTest,
  getTestsByCourse,
  getTestById,
  submitTest,
  getMyAttempts,
  getAttemptById,
};
