
const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  // Connects the review to a specific rental property
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: true
  },

  // Connects the review to the guest who wrote it
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Connects the review to the actual booking
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },

  // Rating must be between 1 and 5 stars
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },

  // Review comment
  comment: {
    type: String,
    required: true,
    trim: true
  }

}, { timestamps: true });

// Prevent multiple reviews for the same booking
ReviewSchema.index(
  { booking: 1 },
  {
    unique: true,
    partialFilterExpression: {
      booking: { $type: 'objectId' }
    }
  }
);

module.exports = mongoose.model('Review', ReviewSchema);
