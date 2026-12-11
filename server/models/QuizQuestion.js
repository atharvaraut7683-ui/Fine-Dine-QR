const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: 300,
    },
    options: {
      type: [String],
      validate: [(arr) => arr.length >= 2 && arr.length <= 6, 'Provide 2 to 6 options'],
      required: true,
    },
    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    points: {
      type: Number,
      default: 10,
      min: 1,
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizQuestion', quizQuestionSchema);
