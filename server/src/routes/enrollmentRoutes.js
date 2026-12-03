const express = require('express');
const { enrollInCourse, getMyCourses } = require('../controllers/enrollmentController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { enrollmentRules } = require('../validators');

const router = express.Router();

router.use(authenticate, authorize('student'));

router.post('/', enrollmentRules, validate, enrollInCourse);
router.get('/my-courses', getMyCourses);

module.exports = router;
