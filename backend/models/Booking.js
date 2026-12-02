
const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({

  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: true
  },

  guest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  startDate: {
    type: Date,
    required: true,
    validate: {
      validator: function (value) {
        return value instanceof Date && !Number.isNaN(value.getTime());
      },
      message: 'Please provide a valid check-in date'
    }
  },

  endDate: {
    type: Date,
    required: true,
    validate: {
      validator: function (value) {
        return value instanceof Date && !Number.isNaN(value.getTime());
      },
      message: 'Please provide a valid check-out date'
    }
  },

  totalPrice: {
    type: Number,
    required: true,
    min: [0.01, 'Total booking price must be greater than zero'],
    validate: {
      validator: Number.isFinite,
      message: 'Total booking price must be a valid number'
    }
  },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled'],
    default: 'confirmed'
  }

}, { timestamps: true });

module.exports = mongoose.model('Booking', BookingSchema, 'bookings');
