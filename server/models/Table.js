const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      trim: true,
      maxlength: 30,
    },
    label: {
      type: String,
      required: [true, 'Table label is required'],
      trim: true,
      maxlength: 60,
    },
    capacity: {
      type: Number,
      min: 1,
      max: 40,
      default: 4,
    },
    qrToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    scanCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

tableSchema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });

module.exports = mongoose.model('Table', tableSchema);
