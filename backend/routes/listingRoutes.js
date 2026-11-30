
const express = require('express');
const router = express.Router();

const {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing
} = require('../controllers/listingController');

const auth = require('../middleware/auth');
const host = require('../middleware/host');

const upload = require('../config/cloudinary');

// CREATE LISTING (HOST ONLY)
router.post('/', auth, host, upload.single('image'), createListing);

// GET ALL LISTINGS (PUBLIC)
router.get('/', getAllListings);

// GET SINGLE LISTING (PUBLIC)
router.get('/:id', getListingById);

// UPDATE LISTING (HOST ONLY)
router.put('/:id', auth, host, upload.single('image'), updateListing);

// DELETE LISTING (HOST ONLY)
router.delete('/:id', auth, host, deleteListing);

module.exports = router;
