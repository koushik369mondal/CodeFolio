const mongoose = require('mongoose');

const userPatternProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatternProblem',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['not_started', 'attempted', 'solved', 'needs_revision'],
      default: 'not_started',
      index: true,
    },
    everSolved: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    lastAttemptedAt: {
      type: Date,
      default: null,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userPatternProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });
userPatternProgressSchema.index({ userId: 1, status: 1 });
userPatternProgressSchema.index({ userId: 1, completedAt: -1 });

userPatternProgressSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('UserPatternProgress', userPatternProgressSchema);
