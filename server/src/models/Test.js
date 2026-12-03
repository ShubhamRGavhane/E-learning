const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  options: {
    type: [String],
    required: [true, 'Answer options are required'],
    validate: {
      validator(arr) {
        return Array.isArray(arr) && arr.length >= 2 && arr.length <= 6 && arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0);
      },
      message: 'Each question must have between 2 and 6 non-empty options',
    },
  },
  correctOptionIndex: {
    type: Number,
    required: [true, 'Correct option index is required'],
    validate: {
      validator(idx) {
        return Number.isInteger(idx) && idx >= 0 && Array.isArray(this.options) && idx < this.options.length;
      },
      message: 'Correct option index must point to a valid option',
    },
  },
});

const testSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
      maxlength: [150, 'Test title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Test description cannot exceed 1000 characters'],
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Test duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [300, 'Duration cannot exceed 300 minutes'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator(qs) {
          if (this.isActive) {
            return Array.isArray(qs) && qs.length >= 1;
          }
          return Array.isArray(qs);
        },
        message: 'An active test must contain at least 1 question',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Test', testSchema);
