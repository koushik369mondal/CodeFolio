const mongoose = require('mongoose');

const dailyTrackerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    phase: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    dayNumber: {
      type: Number,
      min: 1,
      max: 45,
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedProblems: {
      type: Number,
      default: 0,
      min: 0,
      max: 50,
    },
    targetProblems: {
      type: Number,
      default: 4,
      min: 1,
      max: 20,
    },
    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    blindMode: {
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

dailyTrackerSchema.index({ userId: 1, phase: 1, dayNumber: 1 }, { unique: true });
dailyTrackerSchema.index({ userId: 1, phase: 1, completed: 1 });

dailyTrackerSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('DailyTracker', dailyTrackerSchema);
