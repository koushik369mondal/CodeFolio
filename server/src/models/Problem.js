const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
    },
    platform: {
      type: String,
      required: [true, 'Platform is required'],
      enum: {
        values: ['leetcode', 'gfg', 'codechef', 'hackerrank', 'codeforces', 'atcoder', 'other'],
        message: '{VALUE} is not a supported platform',
      },
      lowercase: true,
      trim: true,
    },
    link: {
      type: String,
      required: [true, 'Problem link is required'],
      trim: true,
    },
    externalId: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    topics: {
      type: [String],
      default: [],
      validate: {
        validator: function (arr) {
          return Array.isArray(arr);
        },
        message: 'Topics must be an array of strings',
      },
    },
    difficulty: {
      type: String,
      required: [true, 'Difficulty is required'],
      enum: {
        values: ['easy', 'medium', 'hard'],
        message: '{VALUE} is not a valid difficulty',
      },
      lowercase: true,
      trim: true,
    },
    solutionCode: {
      type: String,
      default: '',
    },
    solutionLanguage: {
      type: String,
      default: 'cpp',
      trim: true,
    },
    timeComplexity: {
      type: String,
      default: '',
      trim: true,
    },
    spaceComplexity: {
      type: String,
      default: '',
      trim: true,
    },
    intuition: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    examples: [
      {
        input: { type: String, default: '' },
        output: { type: String, default: '' },
        explanation: { type: String, default: '' },
      },
    ],
    constraints: {
      type: [String],
      default: [],
    },
    testCases: [
      {
        input: { type: String, required: true },
        expectedOutput: { type: String, required: true },
        isHidden: { type: Boolean, default: false },
      },
    ],
    starterCode: {
      cpp: { type: String, default: '' },
      java: { type: String, default: '' },
      python: { type: String, default: '' },
      javascript: { type: String, default: '' },
    },
    isCompilerReady: {
      type: Boolean,
      default: false,
    },
    // Placement Practice Sheet metadata
    companyTags: {
      type: [String],
      default: [],
    },
    articleUrl: {
      type: String,
      default: '',
      trim: true,
    },
    videoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Not Attempted', 'In Progress', 'Solved', 'Revisit'],
      default: 'Not Attempted',
      trim: true,
    },
    chapter: {
      type: String,
      default: '',
      trim: true,
    },
    pattern: {
      type: String,
      default: '',
      trim: true,
    },
    sequence: {
      type: Number,
      default: 0,
    },
    isPlacementSheet: {
      type: Boolean,
      default: false,
    },
    bookmarked: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Ensure JSON serialization maps _id to id
problemSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const Problem = mongoose.model('Problem', problemSchema);

module.exports = Problem;
