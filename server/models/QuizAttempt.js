const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema(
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
    playerSessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    playerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    playerPhone: {
      type: String,
      trim: true,
      default: '',
    },
    tableNumber: {
      type: String,
      default: '',
    },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizQuestion' },
        selectedOptionIndex: { type: Number },
        isCorrect: { type: Boolean },
      },
    ],
    score: {
      type: Number,
      required: true,
      default: 0,
    },
    maxScore: {
      type: Number,
      required: true,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    timeTakenSeconds: {
      type: Number,
      default: 0,
    },
    rewardClaimed: {
      type: Boolean,
      default: false,
    },
    rewardCouponCode: {
      type: String,
      default: '',
    },
    attemptDateKey: {
      type: String,
      required: true,
      index: true, // YYYY-MM-DD
    },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ restaurantId: 1, attemptDateKey: 1, score: -1 });
quizAttemptSchema.index({ restaurantId: 1, quizId: 1, playerSessionId: 1, attemptDateKey: 1 });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
