const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: 'Access token required',
        code: 'NO_TOKEN'
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false,
          message: 'Token has expired',
          code: 'TOKEN_EXPIRED'
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(403).json({ 
          success: false,
          message: 'Invalid token',
          code: 'INVALID_TOKEN'
        });
      } else {
        throw jwtError;
      }
    }

    // Check if token has required data
    if (!decoded.userId && !decoded.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Invalid token payload',
        code: 'INVALID_TOKEN_PAYLOAD'
      });
    }

    // Find user by ID (support both userId and id in token)
    const userId = decoded.userId || decoded.id;
    const user = await User.findById(userId).select('-password -resetPasswordToken -resetPasswordExpires');
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: 'User not found or account deleted',
        code: 'USER_NOT_FOUND'
      });
    }

    // Check if user account is active (you can add more checks here)
    // For example, if you add an 'isActive' field later
    // if (!user.isActive) {
    //   return res.status(401).json({ 
    //     success: false,
    //     message: 'Account has been deactivated',
    //     code: 'ACCOUNT_DEACTIVATED'
    //   });
    // }

    // Attach user to request
    req.user = user;
    
    // Update user's last activity (optional)
    // You can update lastSeen timestamp here if needed
    // user.lastSeen = new Date();
    // await user.save();

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    // Handle database errors
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid user ID in token',
        code: 'INVALID_USER_ID'
      });
    }

    // Handle unexpected errors
    return res.status(500).json({ 
      success: false,
      message: 'Authentication server error',
      code: 'AUTH_SERVER_ERROR'
    });
  }
};

// Optional: Create a middleware for optional authentication
// This allows the request to proceed even without a token, but attaches user if available
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return next(); // Continue without user
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    const userId = decoded.userId || decoded.id;
    const user = await User.findById(userId).select('-password -resetPasswordToken -resetPasswordExpires');
    
    if (user) {
      req.user = user;
    }
    
    next();
  } catch (error) {
    // For optional auth, we just continue without user on error
    next();
  }
};

// Optional: Create admin authentication middleware
const requireAdmin = async (req, res, next) => {
  try {
    // First authenticate the user
    await authenticateToken(req, res, (err) => {
      if (err) return next(err);
    });

    // Check if user has admin role (you'll need to add this field to your User model)
    // if (req.user.role !== 'admin') {
    //   return res.status(403).json({ 
    //     success: false,
    //     message: 'Admin access required',
    //     code: 'ADMIN_REQUIRED'
    //   });
    // }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin
};