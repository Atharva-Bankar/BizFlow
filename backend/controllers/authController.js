const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { validationResult } = require('express-validator');
const Customer = require('../models/Customer');
const { fail } = require('../utils/access');
async function createAccount(data) {
  let created;
  await Customer.db.transaction(async session => {
    if (await Customer.exists({email:data.email}).session(session)) {
      fail(409,'Existing customer record. Contact the business to verify ownership.');
    }
    const [user] = await User.create([{...data,role:'customer'}],{session});
    await Customer.create([{name:user.name,email:user.email,user:user._id}],{session});
    created = user;
  });
  return created;
}
const User = require('../models/User');
const { logAudit } = require('../utils/auditLogger');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const user = await createAccount({ name, email, password, role: 'customer' });

    await logAudit({
      user,
      action: 'CREATE',
      module: 'auth',
      recordId: user._id,
      description: `New user registered: ${user.name} (${user.email}) as ${user.role}`
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token: generateToken(user._id, user.role),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify a Google ID token and issue a BizFlow JWT
// @route   POST /api/auth/google
// @access  Public
const googleLogin = async (req, res, next) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ success: false, message: 'Google sign-in is not configured' });
    }

    const { credential } = req.body;
    if (typeof credential !== 'string' || credential.length === 0) {
      return res.status(400).json({ success: false, message: 'Google credential is required' });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ success: false, message: 'Google sign-in could not be verified' });
    }

    if (!payload?.email || payload.email_verified !== true) {
      return res.status(401).json({ success: false, message: 'A verified Google email is required' });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });

    if (!user) {
      user = await createAccount({
        name: payload.name || email.split('@')[0],
        email,
        avatar: payload.picture,
        role: 'customer',
      });

      await logAudit({
        user,
        action: 'CREATE',
        module: 'auth',
        recordId: user._id,
        description: `New Google user registered: ${user.name} (${user.email}) as customer`,
      });
    } else if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    } else if (!user.avatar && payload.picture) {
      user.avatar = payload.picture;
      await user.save();
    }

    await logAudit({
      user,
      action: 'LOGIN',
      module: 'auth',
      recordId: user._id,
      description: `User ${user.name} (${user.email}) signed in with Google`,
    });

    return res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user._id, user.role),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }

    await logAudit({
      user,
      action: 'LOGIN',
      module: 'auth',
      recordId: user._id,
      description: `User ${user.name} (${user.email}) logged in successfully`
    });

    res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user._id, user.role),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Protected
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Protected
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;

    await user.save();

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'auth',
      recordId: user._id,
      description: `User ${user.name} updated profile details`
    });

    res.json({ success: true, message: 'Profile updated', user });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Protected
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    await logAudit({
      user: req.user,
      action: 'UPDATE',
      module: 'auth',
      recordId: user._id,
      description: `User ${user.name} changed their password`
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, googleLogin, getMe, updateProfile, changePassword };
