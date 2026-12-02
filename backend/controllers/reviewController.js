
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');

// 1. ADD A REVIEW ONLY AFTER A VERIFIED COMPLETED BOOKING
exports.addReview = async (req, res) => {
  try {
    const { listingId, rating, comment } = req.body;

    // Validate required fields
    if (!listingId || rating === undefined || !comment) {
      return res.status(400).json({
        message: 'Listing ID, rating and comment are required.'
      });
    }

    // Validate listing ID
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({
        message: 'Invalid listing ID.'
      });
    }

    // Validate rating
    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: 'Rating must be a whole number between 1 and 5.'
      });
    }

    // Validate comment
    if (
      typeof comment !== 'string' ||
      !comment.trim() ||
      comment.trim().length > 1000
    ) {
      return res.status(400).json({
        message: 'Comment must contain 1 to 1000 characters.'
      });
    }

    // Check whether the listing exists
    const listing = await Listing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        message: 'Listing not found!'
      });
    }

    // Find a completed confirmed booking belonging to this guest
    const eligibleBookings = await Booking.find({
      listing: listingId,
      guest: req.user.id,
      status: 'confirmed',
      endDate: { $lte: new Date() }
    }).sort({ endDate: -1 });

    if (eligibleBookings.length === 0) {
      return res.status(403).json({
        message: 'You can only review a listing after completing a confirmed stay.'
      });
    }

    // Find a booking that has not already been reviewed
    const bookingIds = eligibleBookings.map(booking => booking._id);

    const existingReviews = await Review.find({
      booking: { $in: bookingIds }
    }).select('booking');

    const reviewedBookingIds = new Set(
      existingReviews.map(review => review.booking.toString())
    );

    const booking = eligibleBookings.find(
      item => !reviewedBookingIds.has(item._id.toString())
    );

    if (!booking) {
      return res.status(400).json({
        message: 'You have already reviewed all your completed bookings for this listing.'
      });
    }

    // Create the review
    const newReview = new Review({
      listing: listingId,
      author: req.user.id,
      booking: booking._id,
      rating: numericRating,
      comment: comment.trim()
    });

    await newReview.save();

    res.status(201).json({
      message: 'Review added successfully!',
      review: newReview
    });

  } catch (err) {
    // Handle duplicate booking review index errors
    if (err.code === 11000) {
      return res.status(400).json({
        message: 'You have already submitted a review for this booking.'
      });
    }

    console.error('Add Review Error:', err.message);

    res.status(500).json({
      message: 'Server Error while adding review.'
    });
  }
};


// 2. GET REVIEWS FOR A SPECIFIC LISTING
exports.getListingReviews = async (req, res) => {
  try {
    const { listingId } = req.params;

    // Validate listing ID
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({
        message: 'Invalid listing ID.'
      });
    }

    // Fetch reviews for this listing
    const reviews = await Review.find({
      listing: listingId
    })
      .populate('author', 'name')
      .sort({ createdAt: -1 });

    // Calculate average rating
    let averageRating = 0;

    if (reviews.length > 0) {
      const totalStars = reviews.reduce(
        (sum, review) => sum + review.rating,
        0
      );

      averageRating = Number(
        (totalStars / reviews.length).toFixed(2)
      );
    }

    res.json({
      totalReviews: reviews.length,
      averageRating,
      reviews
    });

  } catch (err) {
    console.error('Get Listing Reviews Error:', err.message);

    res.status(500).json({
      message: 'Server Error fetching reviews.'
    });
  }
};
