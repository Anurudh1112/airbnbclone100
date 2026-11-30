
const mongoose = require('mongoose');
const Listing = require('../models/Listing');

// 1. CREATE A NEW LISTING
const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      pricePerNight,
      location,
      lat,
      lng,
      amenities
    } = req.body;

    const finalLat = Number(lat);
    const finalLng = Number(lng);
    const finalPrice = Number(pricePerNight);

    if (!Number.isFinite(finalLat) || !Number.isFinite(finalLng)) {
      return res.status(400).json({
        message: 'Latitude and Longitude must be valid numerical coordinate values!'
      });
    }

    if (
      finalLat < -90 ||
      finalLat > 90 ||
      finalLng < -180 ||
      finalLng > 180
    ) {
      return res.status(400).json({
        message: 'Latitude or Longitude is outside the valid range.'
      });
    }

    if (!Number.isFinite(finalPrice) || finalPrice <= 0) {
      return res.status(400).json({
        message: 'Price per night must be a valid positive number.'
      });
    }

    const newListing = new Listing({
      title,
      description,
      pricePerNight: finalPrice,
      location,
      coordinates: {
        lat: finalLat,
        lng: finalLng
      },
      images: req.file ? [req.file.path] : [],
      amenities: amenities
        ? amenities.split(',').map(a => a.trim()).filter(Boolean)
        : [],
      host: req.user.id
    });

    const listing = await newListing.save();

    res.status(201).json(listing);
  } catch (err) {
    console.error('Create Listing Error:', err.message);

    res.status(500).json({
      message: 'Server Error while creating listing'
    });
  }
};

// 2. GET ALL LISTINGS
const getAllListings = async (req, res) => {
  try {
    const listings = await Listing.find()
      .populate('host', 'name email');

    res.json(listings);
  } catch (err) {
    console.error('Get All Listings Error:', err.message);

    res.status(500).json({
      message: 'Server Error fetching listings'
    });
  }
};

// 3. GET SINGLE LISTING BY ID
const getListingById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid listing ID'
      });
    }

    const listing = await Listing.findById(req.params.id)
      .populate('host', 'name email');

    if (!listing) {
      return res.status(404).json({
        message: 'Listing not found!'
      });
    }

    res.json(listing);
  } catch (err) {
    console.error('Get Single Listing Error:', err.message);

    res.status(500).json({
      message: 'Server Error fetching single listing'
    });
  }
};

// 4. UPDATE LISTING
const updateListing = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid listing ID'
      });
    }

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        message: 'Listing not found'
      });
    }

    if (listing.host.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        message: 'You are not authorized to update this listing'
      });
    }

    const {
      title,
      description,
      pricePerNight,
      location,
      lat,
      lng,
      amenities
    } = req.body;

    if (title !== undefined) listing.title = title;
    if (description !== undefined) listing.description = description;
    if (location !== undefined) listing.location = location;

    if (pricePerNight !== undefined) {
      const price = Number(pricePerNight);

      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          message: 'Price per night must be a valid positive number'
        });
      }

      listing.pricePerNight = price;
    }

    if (lat !== undefined || lng !== undefined) {
      const finalLat = Number(lat);
      const finalLng = Number(lng);

      if (
        lat === undefined ||
        lng === undefined ||
        !Number.isFinite(finalLat) ||
        !Number.isFinite(finalLng) ||
        finalLat < -90 ||
        finalLat > 90 ||
        finalLng < -180 ||
        finalLng > 180
      ) {
        return res.status(400).json({
          message: 'Please provide valid latitude and longitude values'
        });
      }

      listing.coordinates = {
        lat: finalLat,
        lng: finalLng
      };
    }

    if (amenities !== undefined) {
      listing.amenities = Array.isArray(amenities)
        ? amenities
        : amenities.split(',').map(a => a.trim()).filter(Boolean);
    }

    if (req.file) {
      listing.images = [req.file.path];
    }

    const updatedListing = await listing.save();

    res.json({
      message: 'Listing updated successfully',
      listing: updatedListing
    });
  } catch (err) {
    console.error('Update Listing Error:', err.message);

    res.status(500).json({
      message: 'Server Error while updating listing'
    });
  }
};

// 5. DELETE LISTING
const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid listing ID'
      });
    }

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        message: 'Listing not found'
      });
    }

    if (listing.host.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        message: 'You are not authorized to delete this listing'
      });
    }

    await Listing.findByIdAndDelete(id);

    res.json({
      message: 'Listing deleted successfully'
    });
  } catch (err) {
    console.error('Delete Listing Error:', err.message);

    res.status(500).json({
      message: 'Server Error while deleting listing'
    });
  }
};

module.exports = {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing
};
