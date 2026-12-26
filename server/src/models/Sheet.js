const mongoose = require('mongoose');

const sheetSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: 'DSA',
      trim: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: ['pattern_library', 'custom'],
      default: 'custom',
    },
    totalPatterns: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    categories: {
      type: [String],
      default: [],
    },
    route: {
      type: String,
      default: '',
      trim: true,
    },
    order: {
      type: Number,
      default: 100,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

sheetSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('Sheet', sheetSchema);
