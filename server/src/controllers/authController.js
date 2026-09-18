const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { 
      name, email, password, collegeId,
      age, gender, college, registrationNumber, teacherUID
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // We no longer accept role from public registration to prevent privilege escalation.
    // However, if the seed scripts use this endpoint (they don't, but just in case),
    // we would need a different mechanism. The user required forcing 'STUDENT'.
    const assignedRole = 'STUDENT';

    if (registrationNumber) {
      const existingStudent = await User.findOne({ registrationNumber });
      if (existingStudent) {
        return res.status(400).json({ message: 'Registration number is already in use' });
      }
    }

    const userData = {
      name,
      email,
      password,
      role: assignedRole,
      collegeId: collegeId || null,
      college: college || 'Lovely Professional University',
      age: age ? Number(age) : undefined,
      gender,
    };

    if (registrationNumber) {
      userData.registrationNumber = registrationNumber;
    }

    const user = await User.create(userData);

    if (user) {
      const newUser = user.toObject();
      delete newUser.password;
      
      res.status(201).json({
        ...newUser,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      const userData = user.toObject();
      delete userData.password;
      
      res.json({
        ...userData,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
};
