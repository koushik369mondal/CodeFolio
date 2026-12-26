const mongoose = require('mongoose');

const userPatternNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    patternId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pattern',
      required: true,
      index: true,
    },
    explanation: {
      type: String,
      default: '',
    },
    whenToUse: {
      type: String,
      default: '',
    },
    coreIntuition: {
      type: String,
      default: '',
    },
    commonApproaches: {
      type: String,
      default: '',
    },
    personalNotes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userPatternNoteSchema.index({ userId: 1, patternId: 1 }, { unique: true });

userPatternNoteSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('UserPatternNote', userPatternNoteSchema);
