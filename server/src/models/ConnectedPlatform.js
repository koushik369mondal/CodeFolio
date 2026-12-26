const mongoose = require('mongoose');

const connectedPlatformSchema = new mongoose.Schema(
  {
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
      trim: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    profileUrl: {
      type: String,
      default: '',
      trim: true,
    },
    connectionStatus: {
      type: String,
      enum: ['connected', 'not_connected', 'syncing', 'sync_failed', 'manual_connection_required'],
      default: 'not_connected',
      index: true,
    },
    verificationMethod: {
      type: String,
      enum: ['public_handle', 'oauth', 'none'],
      default: 'public_handle',
    },
    autoDiscoverySupported: {
      type: Boolean,
      default: false,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: '',
      trim: true,
    },
    totalSynced: {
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

connectedPlatformSchema.index({ userId: 1, platform: 1 }, { unique: true });

connectedPlatformSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('ConnectedPlatform', connectedPlatformSchema);
