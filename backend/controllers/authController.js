
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Helper function to generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      user: {
        id: user.id,
        role: user.role
      }
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};


// 1. REGISTER A NEW USER
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const requestedRole = req.body.role;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email and password are required.'
      });
    }

    // Prevent users from registering themselves as hosts
    if (requestedRole && requestedRole !== 'guest') {
      return res.status(403).json({
        message: 'Public registration is only available for guest accounts.'
      });
    }

    // Validate name
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        message: 'Please enter a valid name.'
      });
    }

    // Validate email
    if (typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        message: 'Please enter a valid email address.'
      });
    }

    // Validate password
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters.'
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Check whether user already exists
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'User already exists with this email!'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Always create public registrations as guests
    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'guest'
    });

    await user.save();

    // Generate JWT token
    const token = generateToken(user);

    res.status(201).json({
      message: 'User registered successfully!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Registration Error:', err.message);

    // Handle duplicate email errors
    if (err.code === 11000) {
      return res.status(400).json({
        message: 'User already exists with this email!'
      });
    }

    res.status(500).json({
      message: 'Server Error during registration.'
    });
  }
};


// 2. LOGIN EXISTING USER
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        message: 'Invalid email or password.'
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(400).json({
        message: 'Invalid Credentials!'
      });
    }

    // Compare password with stored hashed password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: 'Invalid Credentials!'
      });
    }

    // Generate JWT token using the role stored in MongoDB
    const token = generateToken(user);

    res.json({
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login Error:', err.message);

    res.status(500).json({
      message: 'Server Error during login.'
    });
  }
};
