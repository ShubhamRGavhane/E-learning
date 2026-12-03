const { body, param } = require('express-validator');

const mongoIdParam = (name = 'id') => [
  param(name).isMongoId().withMessage(`Invalid ${name} format`),
];

const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'student']).withMessage('Role must be admin or student'),
];

const loginRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
];

const courseRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Course title is required')
    .isLength({ max: 150 }).withMessage('Course title cannot exceed 150 characters'),
  body('description')
    .trim()
    .notEmpty().withMessage('Course description is required')
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('thumbnail')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Thumbnail must be a valid HTTP/HTTPS URL'),
  body('status')
    .optional()
    .isIn(['active', 'disabled']).withMessage('Status must be active or disabled'),
];

const courseStatusRules = [
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['active', 'disabled']).withMessage('Status must be active or disabled'),
];

const enrollmentRules = [
  body('courseId')
    .notEmpty().withMessage('courseId is required')
    .isMongoId().withMessage('Invalid courseId format'),
];

const testRules = [
  body('courseId')
    .notEmpty().withMessage('courseId is required')
    .isMongoId().withMessage('Invalid courseId format'),
  body('title')
    .trim()
    .notEmpty().withMessage('Test title is required')
    .isLength({ max: 150 }).withMessage('Test title cannot exceed 150 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('durationMinutes')
    .notEmpty().withMessage('Duration is required')
    .isInt({ min: 1, max: 300 }).withMessage('Duration must be an integer between 1 and 300 minutes'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean'),
  body('questions')
    .isArray({ min: 1 }).withMessage('Test must contain at least 1 question'),
  body('questions.*.questionText')
    .trim()
    .notEmpty().withMessage('Each question must have non-empty questionText'),
  body('questions.*.options')
    .isArray({ min: 2, max: 6 }).withMessage('Each question must have 2 to 6 options'),
  body('questions.*.options.*')
    .trim()
    .notEmpty().withMessage('Answer options cannot be empty'),
  body('questions.*.correctOptionIndex')
    .isInt({ min: 0 }).withMessage('correctOptionIndex must be a non-negative integer')
    .custom((val, { req, path }) => {
      const match = path.match(/questions\[(\d+)\]/);
      if (match) {
        const idx = Number(match[1]);
        const options = req.body.questions?.[idx]?.options;
        if (Array.isArray(options) && Number(val) >= options.length) {
          throw new Error('correctOptionIndex must be less than the number of options');
        }
      }
      return true;
    }),
];

const testUpdateRules = [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Test title cannot be empty')
    .isLength({ max: 150 }).withMessage('Test title cannot exceed 150 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('durationMinutes')
    .optional()
    .isInt({ min: 1, max: 300 }).withMessage('Duration must be an integer between 1 and 300 minutes'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean'),
  body('questions')
    .optional()
    .isArray({ min: 1 }).withMessage('Test must contain at least 1 question'),
  body('questions.*.questionText')
    .optional()
    .trim()
    .notEmpty().withMessage('Each question must have non-empty questionText'),
  body('questions.*.options')
    .optional()
    .isArray({ min: 2, max: 6 }).withMessage('Each question must have 2 to 6 options'),
  body('questions.*.options.*')
    .optional()
    .trim()
    .notEmpty().withMessage('Answer options cannot be empty'),
  body('questions.*.correctOptionIndex')
    .optional()
    .isInt({ min: 0 }).withMessage('correctOptionIndex must be a non-negative integer')
    .custom((val, { req, path }) => {
      const match = path.match(/questions\[(\d+)\]/);
      if (match) {
        const idx = Number(match[1]);
        const options = req.body.questions?.[idx]?.options;
        if (Array.isArray(options) && Number(val) >= options.length) {
          throw new Error('correctOptionIndex must be less than the number of options');
        }
      }
      return true;
    }),
];

const testStatusRules = [
  body('isActive')
    .notEmpty().withMessage('isActive is required')
    .isBoolean().withMessage('isActive must be a boolean'),
];

const submitTestRules = [
  body('answers')
    .isArray().withMessage('answers must be an array'),
  body('answers.*.questionId')
    .notEmpty().withMessage('questionId is required for each answer')
    .isMongoId().withMessage('Invalid questionId format'),
  body('answers.*.selectedOptionIndex')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === undefined) return true;
      if (!Number.isInteger(val) || val < 0) {
        throw new Error('selectedOptionIndex must be a non-negative integer or null');
      }
      return true;
    }),
];

module.exports = {
  mongoIdParam,
  registerRules,
  loginRules,
  courseRules,
  courseStatusRules,
  enrollmentRules,
  testRules,
  testUpdateRules,
  testStatusRules,
  submitTestRules,
};
