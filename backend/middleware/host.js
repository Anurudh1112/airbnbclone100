
const User = require('../models/User');

module.exports = async (req, res, next) => {
  try {
    // Find the currently logged-in user in the database
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(401).json({
        message: 'User account not found.'
      });
    }

    // Only hosts can perform host-specific actions
    if (user.role !== 'host') {
      return res.status(403).json({
        message: 'Access denied. Only hosts can perform this action.'
      });
    }

    // Continue if the user is a host
    next();

  } catch (err) {
    console.error('Host Authorization Error:', err.message);

    res.status(500).json({
      message: 'Server error during host authorization.'
    });
  }
};
