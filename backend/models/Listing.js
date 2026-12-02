
const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    required: true,
    trim: true
  },

  pricePerNight: {
    type: Number,
    required: true,
    min: [0.01, 'Nightly price must be greater than zero'],
    validate: {
      validator: Number.isFinite,
      message: 'Nightly price must be a valid number'
    }
  },

  location: {
    type: String,
    required: true,
    trim: true
  },

  coordinates: {
    lat: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    lng: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    }
  },

  images: [{ type: String }],

  amenities: [{ type: String }],

  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }

}, { timestamps: true });

module.exports = mongoose.model('Listing', ListingSchema);
