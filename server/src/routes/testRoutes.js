const express = require('express');
const {
  createTest,
  updateTest,
  updateTestStatus,
  deleteTest,
  getTestsByCourse,
  getTestById,
  submitTest,
  getMyAttempts,
  getAttemptById,
} = require('../controllers/testController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  mongoIdParam,
  testRules,
  testUpdateRules,
  testStatusRules,
  submitTestRules,
} = require('../validators');

const router = express.Router();

router.use(authenticate);

// Specific routes must come before /:id
router.get('/attempts/my', authorize('student'), getMyAttempts);
router.get('/attempts/:attemptId', mongoIdParam('attemptId'), validate, getAttemptById);
router.get('/course/:courseId', mongoIdParam('courseId'), validate, getTestsByCourse);

router.post('/', authorize('admin'), testRules, validate, createTest);
router.get('/:id', mongoIdParam('id'), validate, getTestById);
router.put('/:id', authorize('admin'), mongoIdParam('id'), testUpdateRules, validate, updateTest);
router.patch('/:id/status', authorize('admin'), mongoIdParam('id'), testStatusRules, validate, updateTestStatus);
router.delete('/:id', authorize('admin'), mongoIdParam('id'), validate, deleteTest);
router.post('/:id/submit', authorize('student'), mongoIdParam('id'), submitTestRules, validate, submitTest);

module.exports = router;
