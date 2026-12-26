const mongoose = require('mongoose');

const platformSyncLogSchema = new mongoose.Schema(
  {
    connectedPlatformId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConnectedPlatform',
      required: true,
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
    syncStatus: {
      type: String,
      enum: ['syncing', 'success', 'failed'],
      required: true,
      index: true,
    },
    syncedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    skippedDuplicates: {
      type: Number,
      default: 0,
      min: 0,
    },
    errorMessage: {
      type: String,
      default: '',
      trim: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    versionKey: false,
  }
);

platformSyncLogSchema.index({ userId: 1, startedAt: -1 });

platformSyncLogSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('PlatformSyncLog', platformSyncLogSchema);
