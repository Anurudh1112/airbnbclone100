
const express = require('express');
const router = express.Router();

const {
  createBooking,
  getUserBookings,
  getHostBookings,
  updateBookingStatus
} = require('../controllers/bookingController');

const auth = require('../middleware/auth');
const host = require('../middleware/host');

// GUEST: Create booking
router.post('/', auth, createBooking);

// GUEST: View personal bookings
router.get('/my-trips', auth, getUserBookings);

// HOST: View bookings for own listings
router.get('/host-bookings', auth, host, getHostBookings);

// HOST: Confirm or cancel a booking
router.patch('/:bookingId/status', auth, host, updateBookingStatus);

module.exports = router;
