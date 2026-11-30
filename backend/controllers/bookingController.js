
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');

// 1. CREATE A NEW BOOKING
exports.createBooking = async (req, res) => {
  try {
    const { listingId, startDate, endDate } = req.body;

    if (!listingId || !startDate || !endDate) {
      return res.status(400).json({
        message: 'Listing ID, start date and end date are required.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({
        message: 'Invalid listing ID.'
      });
    }

    const requestedStart = new Date(startDate);
    const requestedEnd = new Date(endDate);

    if (
      Number.isNaN(requestedStart.getTime()) ||
      Number.isNaN(requestedEnd.getTime())
    ) {
      return res.status(400).json({
        message: 'Please provide valid booking dates.'
      });
    }

    if (requestedEnd <= requestedStart) {
      return res.status(400).json({
        message: 'Check-out date must be later than check-in date.'
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (requestedStart < today) {
      return res.status(400).json({
        message: 'You cannot book dates in the past.'
      });
    }

    const listing = await Listing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        message: 'The requested listing does not exist!'
      });
    }

    if (
      typeof listing.pricePerNight !== 'number' ||
      !Number.isFinite(listing.pricePerNight) ||
      listing.pricePerNight <= 0
    ) {
      return res.status(400).json({
        message: 'This listing has an invalid nightly price.'
      });
    }

    const millisecondsPerDay = 1000 * 60 * 60 * 24;

    const totalNights = Math.ceil(
      (requestedEnd - requestedStart) / millisecondsPerDay
    );

    const calculatedTotalPrice = totalNights * listing.pricePerNight;

    const conflictingBooking = await Booking.findOne({
      listing: listingId,
      status: 'confirmed',
      startDate: { $lt: requestedEnd },
      endDate: { $gt: requestedStart }
    });

    if (conflictingBooking) {
      return res.status(400).json({
        message: 'Sorry, these dates are already booked! Please select another date range.'
      });
    }

    const newBooking = new Booking({
      listing: listingId,
      guest: req.user.id,
      startDate: requestedStart,
      endDate: requestedEnd,
      totalPrice: calculatedTotalPrice
    });

    const booking = await newBooking.save();

    res.status(201).json({
      message: 'Booking created successfully!',
      booking
    });

  } catch (err) {
    console.error('Booking Creation Error:', err.message);

    res.status(500).json({
      message: 'Server Error while creating booking.'
    });
  }
};


// 2. GET USER BOOKINGS (GUEST)
exports.getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      guest: req.user.id
    })
      .populate('listing', 'title location pricePerNight images')
      .sort({ createdAt: -1 });

    res.json(bookings);

  } catch (err) {
    console.error('Get User Bookings Error:', err.message);

    res.status(500).json({
      message: 'Server Error fetching user bookings.'
    });
  }
};


// 3. GET BOOKINGS FOR HOST'S LISTINGS
exports.getHostBookings = async (req, res) => {
  try {
    // Find only listings owned by the logged-in host.
    const hostListings = await Listing.find({
      host: req.user.id
    }).select('_id');

    const listingIds = hostListings.map(listing => listing._id);

    // Retrieve bookings made for those listings.
    const bookings = await Booking.find({
      listing: { $in: listingIds }
    })
      .populate('guest', 'name email')
      .populate('listing', 'title location pricePerNight images')
      .sort({ createdAt: -1 });

    res.json(bookings);

  } catch (err) {
    console.error('Get Host Bookings Error:', err.message);

    res.status(500).json({
      message: 'Server Error fetching host bookings.'
    });
  }
};


// 4. UPDATE BOOKING STATUS (HOST ONLY)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        message: 'Invalid booking ID.'
      });
    }

    if (!['confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be confirmed or cancelled.'
      });
    }

    const booking = await Booking.findById(bookingId)
      .populate('listing');

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found.'
      });
    }

    if (!booking.listing) {
      return res.status(404).json({
        message: 'Associated listing not found.'
      });
    }

    // Verify that the logged-in host owns this listing.
    if (
      booking.listing.host.toString() !== req.user.id.toString()
    ) {
      return res.status(403).json({
        message: 'You are not authorized to manage this booking.'
      });
    }

    // A cancelled booking cannot be changed again.
    if (booking.status === 'cancelled') {
      return res.status(400).json({
        message: 'This booking has already been cancelled.'
      });
    }

    // Before confirming, check for another confirmed booking
    // with overlapping dates for the same listing.
    if (status === 'confirmed') {
      const conflictingBooking = await Booking.findOne({
        _id: { $ne: booking._id },
        listing: booking.listing._id,
        status: 'confirmed',
        startDate: { $lt: booking.endDate },
        endDate: { $gt: booking.startDate }
      });

      if (conflictingBooking) {
        return res.status(400).json({
          message: 'Cannot confirm this booking because another confirmed booking overlaps with these dates.'
        });
      }
    }

    booking.status = status;

    await booking.save();

    res.json({
      message: `Booking ${status} successfully.`,
      booking
    });

  } catch (err) {
    console.error('Update Booking Status Error:', err.message);

    res.status(500).json({
      message: 'Server Error while updating booking status.'
    });
  }
};
