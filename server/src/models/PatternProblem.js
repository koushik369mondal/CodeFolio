const mongoose = require('mongoose');

const patternProblemSchema = new mongoose.Schema(
  {
    leetcodeNumber: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['easy', 'medium', 'hard'],
      lowercase: true,
      trim: true,
      index: true,
    },
    patternId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pattern',
      required: true,
      index: true,
    },
    patternNumber: {
      type: Number,
      required: true,
      index: true,
    },
    orderInPattern: {
      type: Number,
      default: 1,
    },
    leetcodeUrl: {
      type: String,
      required: true,
      trim: true,
    },
    youtubeUrl: {
      type: String,
      required: true,
      trim: true,
    },
    youtubeLinkType: {
      type: String,
      enum: ['direct', 'search'],
      default: 'search',
    },
    youtubeLabel: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

patternProblemSchema.index({ patternId: 1, orderInPattern: 1 });

patternProblemSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('PatternProblem', patternProblemSchema);
