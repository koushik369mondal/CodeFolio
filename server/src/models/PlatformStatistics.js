const mongoose = require('mongoose');

const platformStatisticsSchema = new mongoose.Schema(
  {
    connectedPlatformId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConnectedPlatform',
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    platform: {
      type: String,
      required: true,
      enum: ['leetcode', 'codeforces', 'gfg', 'codechef'],
      lowercase: true,
    },
    totalSolved: {
      type: Number,
      default: null,
      min: 0,
    },
    easySolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    mediumSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    hardSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: null,
    },
    maxRating: {
      type: Number,
      default: null,
    },
    rank: {
      type: String,
      default: null,
    },
    contestsParticipated: {
      type: Number,
      default: 0,
      min: 0,
    },
    rawStatistics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

platformStatisticsSchema.index({ userId: 1, platform: 1 }, { unique: true });

platformStatisticsSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('PlatformStatistics', platformStatisticsSchema);
