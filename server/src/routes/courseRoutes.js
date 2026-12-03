const express = require('express');
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
  getEnrolledStudents,
} = require('../controllers/courseController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { mongoIdParam, courseRules, courseStatusRules } = require('../validators');

const router = express.Router();

router.use(authenticate);

router.get('/', getCourses);
router.get('/:id', mongoIdParam('id'), validate, getCourseById);
router.post('/', authorize('admin'), courseRules, validate, createCourse);
router.put('/:id', authorize('admin'), mongoIdParam('id'), courseRules, validate, updateCourse);
router.patch('/:id/status', authorize('admin'), mongoIdParam('id'), courseStatusRules, validate, updateCourseStatus);
router.delete('/:id', authorize('admin'), mongoIdParam('id'), validate, deleteCourse);
router.get('/:id/students', authorize('admin'), mongoIdParam('id'), validate, getEnrolledStudents);

module.exports = router;
