// require('dotenv').config();
// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');
// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');

// const app = express();

// // Middleware
// app.use(cors());
// app.use(express.json());

// // MongoDB Connection
// const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatapp';

// console.log('🔗 Connecting to MongoDB...');

// mongoose.connect(MONGODB_URI)
// .then(() => {
//   console.log('✅ MongoDB Connected Successfully!');
//   console.log('📊 Database:', mongoose.connection.name);
// })
// .catch((error) => {
//   console.error('❌ MongoDB Connection Failed:', error.message);
//   process.exit(1);
// });

// // Configure multer for file uploads
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     const uploadDir = 'uploads/';
//     if (!fs.existsSync(uploadDir)) {
//       fs.mkdirSync(uploadDir, { recursive: true });
//     }
//     cb(null, uploadDir);
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// const fileFilter = (req, file, cb) => {
//   // Allow images and videos
//   if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
//     cb(null, true);
//   } else {
//     cb(new Error('Only image and video files are allowed!'), false);
//   }
// };

// const upload = multer({
//   storage: storage,
//   fileFilter: fileFilter,
//   limits: {
//     fileSize: 50 * 1024 * 1024 // 50MB limit
//   }
// });

// // Serve static files from uploads directory
// app.use('/uploads', express.static('uploads'));

// // User Schema (Updated with profile fields)
// const userSchema = new mongoose.Schema({
//   username: { 
//     type: String, 
//     required: true, 
//     unique: true,
//     trim: true
//   },
//   email: { 
//     type: String, 
//     required: true, 
//     unique: true,
//     trim: true,
//     lowercase: true
//   },
//   password: { 
//     type: String, 
//     required: true 
//   },
//   firstName: {
//     type: String,
//     trim: true,
//     maxlength: [50, 'First name cannot exceed 50 characters']
//   },
//   lastName: {
//     type: String,
//     trim: true,
//     maxlength: [50, 'Last name cannot exceed 50 characters']
//   },
//   avatar: { 
//     type: String, 
//     default: 'http://localhost:5000/uploads/avatars/default-avatar.png' 
//   },
//   bio: {
//     type: String,
//     maxlength: [500, 'Bio cannot exceed 500 characters'],
//     trim: true
//   },
//   gender: {
//     type: String,
//     enum: {
//       values: ['male', 'female', 'other', 'prefer-not-to-say'],
//       message: 'Gender must be male, female, other, or prefer-not-to-say'
//     },
//     trim: true
//   },
//   status: {
//     type: String,
//     enum: {
//       values: ['online', 'away', 'busy', 'offline'],
//       message: 'Status must be online, away, busy, or offline'
//     },
//     default: 'online'
//   },
//   isOnline: { type: Boolean, default: false },
//   lastSeen: { type: Date, default: Date.now }
// }, { 
//   timestamps: true 
// });

// const User = mongoose.model('User', userSchema);

// // Message Schema (Updated for files)
// const messageSchema = new mongoose.Schema({
//   sender: { 
//     type: mongoose.Schema.Types.ObjectId, 
//     ref: 'User', 
//     required: true 
//   },
//   receiver: { 
//     type: mongoose.Schema.Types.ObjectId, 
//     ref: 'User', 
//     required: true 
//   },
//   content: { 
//     type: String, 
//     required: function() { return !this.file; }
//   },
//   file: {
//     filename: String,
//     originalName: String,
//     mimetype: String,
//     size: Number,
//     url: String
//   },
//   timestamp: { 
//     type: Date, 
//     default: Date.now 
//   },
//   isRead: { 
//     type: Boolean, 
//     default: false 
//   }
// });

// const Message = mongoose.model('Message', messageSchema);

// // Connection Schema
// const connectionSchema = new mongoose.Schema({
//   user1: { 
//     type: mongoose.Schema.Types.ObjectId, 
//     ref: 'User', 
//     required: true 
//   },
//   user2: { 
//     type: mongoose.Schema.Types.ObjectId, 
//     ref: 'User', 
//     required: true 
//   },
//   status: {
//     type: String,
//     enum: ['pending', 'accepted', 'blocked'],
//     default: 'accepted' // For simplicity, auto-accept connections
//   },
//   connectedAt: { 
//     type: Date, 
//     default: Date.now 
//   }
// });

// // Add indexes for better performance
// connectionSchema.index({ user1: 1, user2: 1 });
// connectionSchema.index({ user1: 1, status: 1 });
// connectionSchema.index({ user2: 1, status: 1 });

// const Connection = mongoose.model('Connection', connectionSchema);

// // BlockedUser Schema
// const blockedUserSchema = new mongoose.Schema({
//   blocker: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   blocked: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   reason: {
//     type: String,
//     default: ''
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now
//   }
// });

// // Ensure unique blocker-blocked combination
// blockedUserSchema.index({ blocker: 1, blocked: 1 }, { unique: true });

// const BlockedUser = mongoose.model('BlockedUser', blockedUserSchema);

// // JWT Authentication Middleware
// const authenticateToken = (req, res, next) => {
//   const authHeader = req.headers['authorization'];
//   const token = authHeader && authHeader.split(' ')[1];

//   if (!token) {
//     return res.status(401).json({ 
//       success: false,
//       message: 'Access token required' 
//     });
//   }

//   jwt.verify(token, process.env.JWT_SECRET || 'chat-app-secret', (err, decoded) => {
//     if (err) {
//       return res.status(403).json({ 
//         success: false,
//         message: 'Invalid token' 
//       });
//     }
//     req.userId = decoded.userId;
//     next();
//   });
// };

// // Create uploads/avatars directory if it doesn't exist
// const avatarsDir = 'uploads/avatars';
// if (!fs.existsSync(avatarsDir)) {
//   fs.mkdirSync(avatarsDir, { recursive: true });
// }

// // Configure multer for avatar uploads
// const avatarStorage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, avatarsDir);
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// const avatarFileFilter = (req, file, cb) => {
//   if (file.mimetype.startsWith('image/')) {
//     cb(null, true);
//   } else {
//     cb(new Error('Only image files are allowed!'), false);
//   }
// };

// const avatarUpload = multer({
//   storage: avatarStorage,
//   fileFilter: avatarFileFilter,
//   limits: {
//     fileSize: 2 * 1024 * 1024 // 2MB limit for avatars
//   }
// });

// // Routes

// // Register
// app.post('/api/register', async (req, res) => {
//   try {
//     console.log('📝 Registration attempt:', req.body);
    
//     const { username, email, password } = req.body;

//     if (!username || !email || !password) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'All fields are required' 
//       });
//     }

//     // Username validation
//     if (username.length < 4) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Username must be at least 4 characters long' 
//       });
//     }

//     // Password validation
//     const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
//     if (!passwordRegex.test(password)) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number' 
//       });
//     }

//     // Email validation
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     if (!emailRegex.test(email)) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Please enter a valid email address' 
//       });
//     }

//     // Check if user exists
//     const existingUser = await User.findOne({ 
//       $or: [
//         { email: email.toLowerCase().trim() }, 
//         { username: username.trim() }
//       ] 
//     });

//     if (existingUser) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'User already exists with this email or username' 
//       });
//     }

//     // Hash password
//     const hashedPassword = await bcrypt.hash(password, 12);

//     // Create user
//     const user = new User({
//       username: username.trim(),
//       email: email.toLowerCase().trim(),
//       password: hashedPassword,
//       avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&color=fff`
//     });

//     await user.save();
//     console.log('✅ User registered:', user.username);

//     // Generate token
//     const token = jwt.sign(
//       { userId: user._id },
//       process.env.JWT_SECRET || 'chat-app-secret',
//       { expiresIn: '7d' }
//     );

//     res.status(201).json({
//       success: true,
//       message: 'Registration successful',
//       token,
//       user: {
//         id: user._id,
//         username: user.username,
//         email: user.email,
//         avatar: user.avatar,
//         firstName: user.firstName,
//         lastName: user.lastName,
//         bio: user.bio,
//         gender: user.gender,
//         status: user.status,
//         isOnline: user.isOnline
//       }
//     });

//   } catch (error) {
//     console.error('❌ Registration error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error during registration',
//       error: error.message 
//     });
//   }
// });

// // Login
// app.post('/api/login', async (req, res) => {
//   try {
//     console.log('🔐 Login attempt:', req.body);
    
//     const { login, password } = req.body;

//     if (!login || !password) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Username/Email and password are required' 
//       });
//     }

//     // Find user by email OR username
//     const user = await User.findOne({ 
//       $or: [
//         { email: login.toLowerCase().trim() },
//         { username: login.trim() }
//       ]
//     });
    
//     if (!user) {
//       console.log('❌ User not found:', login);
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid username/email or password' 
//       });
//     }

//     // Check password
//     const isValidPassword = await bcrypt.compare(password, user.password);
//     if (!isValidPassword) {
//       console.log('❌ Invalid password for:', login);
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid username/email or password' 
//       });
//     }

//     // Update online status
//     user.isOnline = true;
//     user.lastSeen = new Date();
//     await user.save();

//     // Generate token
//     const token = jwt.sign(
//       { userId: user._id },
//       process.env.JWT_SECRET || 'chat-app-secret',
//       { expiresIn: '7d' }
//     );

//     console.log('✅ Login successful:', user.username);

//     res.json({
//       success: true,
//       message: 'Login successful',
//       token,
//       user: {
//         id: user._id,
//         username: user.username,
//         email: user.email,
//         avatar: user.avatar,
//         firstName: user.firstName,
//         lastName: user.lastName,
//         bio: user.bio,
//         gender: user.gender,
//         status: user.status,
//         isOnline: user.isOnline
//       }
//     });

//   } catch (error) {
//     console.error('❌ Login error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error during login',
//       error: error.message 
//     });
//   }
// });

// // Get all users (Updated with block status)
// app.get('/api/users', authenticateToken, async (req, res) => {
//   try {
//     const users = await User.find({ _id: { $ne: req.userId } })
//       .select('username email avatar firstName lastName bio gender status isOnline lastSeen')
//       .sort({ isOnline: -1, username: 1 });

//     // Get blocked users for current user
//     const blockedUsers = await BlockedUser.find({ 
//       blocker: req.userId 
//     }).select('blocked');

//     const blockedUserIds = blockedUsers.map(b => b.blocked.toString());

//     // Add block status to each user
//     const usersWithBlockStatus = users.map(user => {
//       const userObj = user.toObject();
//       userObj.isBlockedByYou = blockedUserIds.includes(user._id.toString());
//       return userObj;
//     });

//     res.json({
//       success: true,
//       data: usersWithBlockStatus
//     });
//   } catch (error) {
//     console.error('❌ Get users error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error',
//       error: error.message 
//     });
//   }
// });

// // Get messages between users (Updated with block check)
// app.get('/api/messages/:userId', authenticateToken, async (req, res) => {
//   try {
//     const { userId } = req.params;
    
//     console.log('📨 Getting messages between:', req.userId, 'and', userId);

//     // Check block status first
//     const blockCheck = await BlockedUser.findOne({
//       $or: [
//         { blocker: req.userId, blocked: userId },
//         { blocker: userId, blocked: req.userId }
//       ]
//     });

//     if (blockCheck) {
//       // Return empty messages if blocked
//       return res.json({
//         success: true,
//         data: [],
//         blocked: true,
//         direction: blockCheck.blocker.toString() === req.userId ? 
//           'you_blocked' : 'they_blocked'
//       });
//     }

//     const messages = await Message.find({
//       $or: [
//         { sender: req.userId, receiver: userId },
//         { sender: userId, receiver: req.userId }
//       ]
//     })
//     .populate('sender', 'username avatar firstName lastName')
//     .populate('receiver', 'username avatar firstName lastName')
//     .sort({ timestamp: 1 });

//     console.log(`📩 Found ${messages.length} messages`);

//     res.json({
//       success: true,
//       data: messages,
//       blocked: false
//     });
//   } catch (error) {
//     console.error('❌ Get messages error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error',
//       error: error.message 
//     });
//   }
// });

// // Send message (Updated with block check)
// app.post('/api/messages', authenticateToken, upload.single('file'), async (req, res) => {
//   try {
//     const { receiverId, content } = req.body;
//     const file = req.file;

//     console.log('📤 Sending message:', {
//       from: req.userId,
//       to: receiverId,
//       content: content,
//       file: file ? file.filename : 'none'
//     });

//     if (!receiverId || (!content && !file)) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Receiver ID and content or file are required' 
//       });
//     }

//     // Check if receiver exists
//     const receiver = await User.findById(receiverId);
//     if (!receiver) {
//       return res.status(404).json({ 
//         success: false,
//         message: 'Receiver not found' 
//       });
//     }

//     // Check block status before sending message
//     const blockCheck = await BlockedUser.findOne({
//       $or: [
//         { blocker: req.userId, blocked: receiverId },
//         { blocker: receiverId, blocked: req.userId }
//       ]
//     });

//     if (blockCheck) {
//       const direction = blockCheck.blocker.toString() === req.userId ? 
//         'You have blocked this user' : 'This user has blocked you';
      
//       return res.status(403).json({ 
//         success: false,
//         message: `Cannot send message. ${direction}.`
//       });
//     }

//     const messageData = {
//       sender: req.userId,
//       receiver: receiverId,
//       content: content || '',
//     };

//     // Add file info if file was uploaded
//     if (file) {
//       messageData.file = {
//         filename: file.filename,
//         originalName: file.originalname,
//         mimetype: file.mimetype,
//         size: file.size,
//         url: `/uploads/${file.filename}`
//       };
//     }

//     const message = new Message(messageData);
//     await message.save();

//     console.log('✅ Message saved to DB:', message._id);

//     // Populate the message with user data
//     const populatedMessage = await Message.findById(message._id)
//       .populate('sender', 'username avatar firstName lastName')
//       .populate('receiver', 'username avatar firstName lastName');

//     res.status(201).json({
//       success: true,
//       data: populatedMessage
//     });

//   } catch (error) {
//     console.error('❌ Send message error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error',
//       error: error.message 
//     });
//   }
// });

// // CONNECTION ROUTES

// // @route   POST /api/connections/connect
// // @desc    Create a connection between users
// // @access  Private
// app.post('/api/connections/connect', authenticateToken, async (req, res) => {
//   try {
//     const { targetUserId } = req.body;

//     if (!targetUserId) {
//       return res.status(400).json({
//         success: false,
//         message: 'Target user ID is required'
//       });
//     }

//     // Check if users are the same
//     if (req.userId === targetUserId) {
//       return res.status(400).json({
//         success: false,
//         message: 'Cannot connect with yourself'
//       });
//     }

//     // Check if connection already exists
//     const existingConnection = await Connection.findOne({
//       $or: [
//         { user1: req.userId, user2: targetUserId },
//         { user1: targetUserId, user2: req.userId }
//       ]
//     });

//     if (existingConnection) {
//       return res.status(400).json({
//         success: false,
//         message: 'Connection already exists'
//       });
//     }

//     // Check if target user exists
//     const targetUser = await User.findById(targetUserId);
//     if (!targetUser) {
//       return res.status(404).json({
//         success: false,
//         message: 'Target user not found'
//       });
//     }

//     // Create connection
//     const connection = new Connection({
//       user1: req.userId,
//       user2: targetUserId,
//       status: 'accepted'
//     });

//     await connection.save();

//     // Populate the connection with user data
//     const populatedConnection = await Connection.findById(connection._id)
//       .populate('user1', 'username avatar firstName lastName isOnline')
//       .populate('user2', 'username avatar firstName lastName isOnline');

//     res.status(201).json({
//       success: true,
//       message: 'Connection established successfully',
//       data: populatedConnection
//     });

//   } catch (error) {
//     console.error('Error creating connection:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // @route   GET /api/connections/user/:userId
// // @desc    Get all connections for a user
// // @access  Private
// app.get('/api/connections/user/:userId', authenticateToken, async (req, res) => {
//   try {
//     const { userId } = req.params;
//     const page = parseInt(req.query.page) || 1;
//     const limit = parseInt(req.query.limit) || 20;
//     const skip = (page - 1) * limit;

//     const connections = await Connection.find({
//       $or: [
//         { user1: userId, status: 'accepted' },
//         { user2: userId, status: 'accepted' }
//       ]
//     })
//     .populate('user1', 'username avatar firstName lastName isOnline lastSeen')
//     .populate('user2', 'username avatar firstName lastName isOnline lastSeen')
//     .sort({ connectedAt: -1 })
//     .skip(skip)
//     .limit(limit);

//     const total = await Connection.countDocuments({
//       $or: [
//         { user1: userId, status: 'accepted' },
//         { user2: userId, status: 'accepted' }
//       ]
//     });

//     // Extract the other user from each connection
//     const connectedUsers = connections.map(connection => {
//       const otherUser = connection.user1._id.toString() === userId ? connection.user2 : connection.user1;
//       return {
//         ...otherUser.toObject(),
//         connectedAt: connection.connectedAt,
//         connectionId: connection._id
//       };
//     });

//     res.json({
//       success: true,
//       data: connectedUsers,
//       pagination: {
//         page,
//         limit,
//         total,
//         pages: Math.ceil(total / limit)
//       }
//     });

//   } catch (error) {
//     console.error('Error fetching connections:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // @route   GET /api/connections/check/:targetUserId
// // @desc    Check if connection exists between users
// // @access  Private
// app.get('/api/connections/check/:targetUserId', authenticateToken, async (req, res) => {
//   try {
//     const { targetUserId } = req.params;

//     const connection = await Connection.findOne({
//       $or: [
//         { user1: req.userId, user2: targetUserId, status: 'accepted' },
//         { user1: targetUserId, user2: req.userId, status: 'accepted' }
//       ]
//     });

//     res.json({
//       success: true,
//       data: {
//         isConnected: !!connection,
//         connection: connection
//       }
//     });

//   } catch (error) {
//     console.error('Error checking connection:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // @route   DELETE /api/connections/:connectionId
// // @desc    Remove a connection
// // @access  Private
// app.delete('/api/connections/:connectionId', authenticateToken, async (req, res) => {
//   try {
//     const { connectionId } = req.params;

//     const connection = await Connection.findOne({
//       _id: connectionId,
//       $or: [
//         { user1: req.userId },
//         { user2: req.userId }
//       ]
//     });

//     if (!connection) {
//       return res.status(404).json({
//         success: false,
//         message: 'Connection not found'
//       });
//     }

//     await Connection.findByIdAndDelete(connectionId);

//     res.json({
//       success: true,
//       message: 'Connection removed successfully'
//     });

//   } catch (error) {
//     console.error('Error removing connection:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // @route   DELETE /api/connections/user/:targetUserId
// // @desc    Remove connection by target user ID (more intuitive)
// // @access  Private
// app.delete('/api/connections/user/:targetUserId', authenticateToken, async (req, res) => {
//   try {
//     const { targetUserId } = req.params;

//     const connection = await Connection.findOneAndDelete({
//       $or: [
//         { user1: req.userId, user2: targetUserId },
//         { user1: targetUserId, user2: req.userId }
//       ]
//     });

//     if (!connection) {
//       return res.status(404).json({
//         success: false,
//         message: 'Connection not found'
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Connection removed successfully'
//     });

//   } catch (error) {
//     console.error('Error removing connection:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // @route   GET /api/connections/status/:targetUserId
// // @desc    Get detailed connection status between users
// // @access  Private
// app.get('/api/connections/status/:targetUserId', authenticateToken, async (req, res) => {
//   try {
//     const { targetUserId } = req.params;

//     const connection = await Connection.findOne({
//       $or: [
//         { user1: req.userId, user2: targetUserId },
//         { user1: targetUserId, user2: req.userId }
//       ]
//     });

//     let status = 'not_connected';
//     if (connection) {
//       status = connection.status;
//       if (connection.status === 'accepted') {
//         status = 'connected';
//       }
//     }

//     res.json({
//       success: true,
//       data: {
//         status,
//         connection
//       }
//     });

//   } catch (error) {
//     console.error('Error checking connection status:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // BLOCK USER ROUTES

// // @route   POST /api/block/block
// // @desc    Block a user
// // @access  Private
// app.post('/api/block/block', authenticateToken, async (req, res) => {
//   try {
//     const { blockedId, reason } = req.body;
//     const blockerId = req.userId;

//     if (!blockedId) {
//       return res.status(400).json({
//         success: false,
//         message: 'Blocked user ID is required'
//       });
//     }

//     if (blockerId === blockedId) {
//       return res.status(400).json({
//         success: false,
//         message: 'You cannot block yourself'
//       });
//     }

//     // Check if user exists
//     const userToBlock = await User.findById(blockedId);
//     if (!userToBlock) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     // Check if already blocked
//     const existingBlock = await BlockedUser.findOne({
//       blocker: blockerId,
//       blocked: blockedId
//     });

//     if (existingBlock) {
//       return res.status(400).json({
//         success: false,
//         message: 'User is already blocked'
//       });
//     }

//     // Create block
//     const blockedUser = new BlockedUser({
//       blocker: blockerId,
//       blocked: blockedId,
//       reason: reason || ''
//     });

//     await blockedUser.save();

//     // Populate the blocked user info for response
//     await blockedUser.populate('blocked', 'username email avatar isOnline');

//     res.status(200).json({
//       success: true,
//       message: 'User blocked successfully',
//       data: blockedUser
//     });

//   } catch (error) {
//     console.error('Block user error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while blocking user'
//     });
//   }
// });

// // @route   POST /api/block/unblock
// // @desc    Unblock a user
// // @access  Private
// app.post('/api/block/unblock', authenticateToken, async (req, res) => {
//   try {
//     const { blockedId } = req.body;
//     const blockerId = req.userId;

//     if (!blockedId) {
//       return res.status(400).json({
//         success: false,
//         message: 'Blocked user ID is required'
//       });
//     }

//     const result = await BlockedUser.findOneAndDelete({
//       blocker: blockerId,
//       blocked: blockedId
//     });

//     if (!result) {
//       return res.status(404).json({
//         success: false,
//         message: 'User is not blocked'
//       });
//     }

//     res.status(200).json({
//       success: true,
//       message: 'User unblocked successfully'
//     });

//   } catch (error) {
//     console.error('Unblock user error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while unblocking user'
//     });
//   }
// });

// // @route   GET /api/block/blocked-users
// // @desc    Get blocked users list
// // @access  Private
// app.get('/api/block/blocked-users', authenticateToken, async (req, res) => {
//   try {
//     const blockerId = req.userId;

//     const blockedUsers = await BlockedUser.find({ blocker: blockerId })
//       .populate('blocked', 'username email avatar firstName lastName isOnline lastSeen status')
//       .sort({ createdAt: -1 });

//     res.status(200).json({
//       success: true,
//       data: blockedUsers
//     });

//   } catch (error) {
//     console.error('Get blocked users error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while fetching blocked users'
//     });
//   }
// });

// // @route   GET /api/block/check-block-status/:userId
// // @desc    Check if user is blocked
// // @access  Private
// app.get('/api/block/check-block-status/:userId', authenticateToken, async (req, res) => {
//   try {
//     const { userId } = req.params;
//     const currentUserId = req.userId;

//     const isBlocked = await BlockedUser.findOne({
//       $or: [
//         { blocker: currentUserId, blocked: userId },
//         { blocker: userId, blocked: currentUserId }
//       ]
//     });

//     res.status(200).json({
//       success: true,
//       data: {
//         isBlocked: !!isBlocked,
//         direction: isBlocked ? 
//           (isBlocked.blocker.toString() === currentUserId ? 'you_blocked' : 'they_blocked') 
//           : null
//       }
//     });

//   } catch (error) {
//     console.error('Check block status error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while checking block status'
//     });
//   }
// });

// // PROFILE ROUTES

// // Get user profile
// app.get('/api/user/profile', authenticateToken, async (req, res) => {
//   try {
//     const user = await User.findById(req.userId);
    
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     res.json({
//       success: true,
//       data: user
//     });
//   } catch (error) {
//     console.error('❌ Get profile error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // Get user profile with block status
// app.get('/api/user/:userId/profile', authenticateToken, async (req, res) => {
//   try {
//     const { userId } = req.params;

//     const user = await User.findById(userId)
//       .select('username email avatar firstName lastName bio gender status isOnline lastSeen');
    
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     // Check block status in both directions
//     const blockStatus = await BlockedUser.findOne({
//       $or: [
//         { blocker: req.userId, blocked: userId },
//         { blocker: userId, blocked: req.userId }
//       ]
//     });

//     const userData = user.toObject();
//     if (blockStatus) {
//       userData.blockStatus = {
//         isBlocked: true,
//         direction: blockStatus.blocker.toString() === req.userId ? 
//           'you_blocked' : 'they_blocked'
//       };
//     } else {
//       userData.blockStatus = {
//         isBlocked: false,
//         direction: null
//       };
//     }

//     res.json({
//       success: true,
//       data: userData
//     });
//   } catch (error) {
//     console.error('❌ Get user profile error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // Update user profile
// app.put('/api/user/profile', authenticateToken, avatarUpload.single('avatar'), async (req, res) => {
//   try {
//     // Only allow specific fields to be updated
//     const allowedFields = ['firstName', 'lastName', 'bio', 'gender'];
//     const updates = {};
    
//     allowedFields.forEach(field => {
//       if (req.body[field] !== undefined) {
//         updates[field] = req.body[field];
//       }
//     });

//     const user = await User.findById(req.userId);
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     // Update allowed fields
//     Object.keys(updates).forEach(key => {
//       user[key] = updates[key];
//     });

//     // Handle avatar upload
//     if (req.file) {
//       // Delete old avatar if it exists and is not the default
//       if (user.avatar && !user.avatar.includes('default-avatar') && !user.avatar.includes('ui-avatars.com')) {
//         const oldAvatarPath = user.avatar.replace('http://localhost:5000/', '');
//         if (fs.existsSync(oldAvatarPath)) {
//           fs.unlinkSync(oldAvatarPath);
//         }
//       }
      
//       // Set new avatar path
//       user.avatar = `http://localhost:5000/uploads/avatars/${req.file.filename}`;
//     }

//     // Handle avatar removal
//     if (req.body.avatar === '' || req.body.removeAvatar === 'true') {
//       if (user.avatar && !user.avatar.includes('default-avatar') && !user.avatar.includes('ui-avatars.com')) {
//         const oldAvatarPath = user.avatar.replace('http://localhost:5000/', '');
//         if (fs.existsSync(oldAvatarPath)) {
//           fs.unlinkSync(oldAvatarPath);
//         }
//       }
//       user.avatar = 'http://localhost:5000/uploads/avatars/default-avatar.png';
//     }

//     await user.save();

//     res.json({
//       success: true,
//       message: 'Profile updated successfully',
//       data: user
//     });

//   } catch (error) {
//     console.error('❌ Update profile error:', error);
    
//     if (error instanceof multer.MulterError) {
//       if (error.code === 'LIMIT_FILE_SIZE') {
//         return res.status(400).json({
//           success: false,
//           message: 'File too large. Maximum size is 2MB.'
//         });
//       }
//     }

//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // Update user status
// app.put('/api/user/status', authenticateToken, async (req, res) => {
//   try {
//     const { status, isOnline } = req.body;

//     const user = await User.findById(req.userId);
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     if (status) {
//       user.status = status;
//     }

//     if (isOnline !== undefined) {
//       user.isOnline = isOnline;
//       if (!isOnline) {
//         user.lastSeen = new Date();
//       }
//     }

//     await user.save();

//     res.json({
//       success: true,
//       message: 'Status updated successfully',
//       data: {
//         status: user.status,
//         isOnline: user.isOnline,
//         lastSeen: user.lastSeen
//       }
//     });

//   } catch (error) {
//     console.error('❌ Update status error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // Search users
// app.get('/api/user/search', authenticateToken, async (req, res) => {
//   try {
//     const { q } = req.query;
    
//     if (!q || q.trim() === '') {
//       return res.json({
//         success: true,
//         data: []
//       });
//     }

//     const users = await User.find({
//       $and: [
//         { _id: { $ne: req.userId } }, // Exclude current user
//         {
//           $or: [
//             { username: { $regex: q, $options: 'i' } },
//             { email: { $regex: q, $options: 'i' } },
//             { firstName: { $regex: q, $options: 'i' } },
//             { lastName: { $regex: q, $options: 'i' } }
//           ]
//         }
//       ]
//     }).select('username email avatar firstName lastName status isOnline');

//     res.json({
//       success: true,
//       data: users
//     });

//   } catch (error) {
//     console.error('❌ Search users error:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error'
//     });
//   }
// });

// // Forgot Password
// app.post('/api/forgot-password', async (req, res) => {
//   try {
//     const { email } = req.body;

//     if (!email) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Email is required' 
//       });
//     }

//     // Find user by email
//     const user = await User.findOne({ email: email.toLowerCase().trim() });
    
//     if (!user) {
//       // Don't reveal if email exists or not for security
//       return res.json({
//         success: true,
//         message: 'If the email exists, a password reset link has been sent'
//       });
//     }

//     // Generate reset token (valid for 1 hour)
//     const resetToken = jwt.sign(
//       { userId: user._id, type: 'password_reset' },
//       process.env.JWT_SECRET || 'chat-app-secret',
//       { expiresIn: '1h' }
//     );

//     // For demo purposes, return the reset token
//     console.log(`📧 Password reset token for ${user.email}: ${resetToken}`);
    
//     res.json({
//       success: true,
//       message: 'If the email exists, a password reset link has been sent',
//       resetToken: resetToken,
//       demoNote: 'In production, this token would be sent via email'
//     });

//   } catch (error) {
//     console.error('❌ Forgot password error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error during password reset request',
//       error: error.message 
//     });
//   }
// });

// // Reset Password
// app.post('/api/reset-password', async (req, res) => {
//   try {
//     const { token, newPassword } = req.body;

//     if (!token || !newPassword) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Token and new password are required' 
//       });
//     }

//     // Verify reset token
//     let decoded;
//     try {
//       decoded = jwt.verify(token, process.env.JWT_SECRET || 'chat-app-secret');
//     } catch (error) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid or expired reset token' 
//       });
//     }

//     // Check if token is a password reset token
//     if (decoded.type !== 'password_reset') {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid reset token' 
//       });
//     }

//     // Password validation
//     const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
//     if (!passwordRegex.test(newPassword)) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number' 
//       });
//     }

//     // Find user and update password
//     const user = await User.findById(decoded.userId);
//     if (!user) {
//       return res.status(404).json({ 
//         success: false,
//         message: 'User not found' 
//       });
//     }

//     // Hash new password
//     const hashedPassword = await bcrypt.hash(newPassword, 12);
//     user.password = hashedPassword;
//     await user.save();

//     console.log(`✅ Password reset successful for user: ${user.email}`);

//     res.json({
//       success: true,
//       message: 'Password has been reset successfully'
//     });

//   } catch (error) {
//     console.error('❌ Reset password error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error during password reset',
//       error: error.message 
//     });
//   }
// });

// // Verify Reset Token
// app.post('/api/verify-reset-token', async (req, res) => {
//   try {
//     const { token } = req.body;

//     if (!token) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Token is required' 
//       });
//     }

//     // Verify reset token
//     let decoded;
//     try {
//       decoded = jwt.verify(token, process.env.JWT_SECRET || 'chat-app-secret');
//     } catch (error) {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid or expired reset token' 
//       });
//     }

//     // Check if token is a password reset token
//     if (decoded.type !== 'password_reset') {
//       return res.status(400).json({ 
//         success: false,
//         message: 'Invalid reset token' 
//       });
//     }

//     // Check if user exists
//     const user = await User.findById(decoded.userId);
//     if (!user) {
//       return res.status(404).json({ 
//         success: false,
//         message: 'User not found' 
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Reset token is valid',
//       email: user.email
//     });

//   } catch (error) {
//     console.error('❌ Verify token error:', error);
//     res.status(500).json({ 
//       success: false,
//       message: 'Server error during token verification',
//       error: error.message 
//     });
//   }
// });

// // Health check
// app.get('/api/health', (req, res) => {
//   res.json({ 
//     success: true,
//     message: 'Server is running',
//     database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
//     timestamp: new Date().toISOString()
//   });
// });

// // Error handling middleware for multer
// app.use((error, req, res, next) => {
//   if (error instanceof multer.MulterError) {
//     if (error.code === 'LIMIT_FILE_SIZE') {
//       return res.status(400).json({
//         success: false,
//         message: 'File too large. Maximum size is 50MB.'
//       });
//     }
//   }
//   res.status(500).json({
//     success: false,
//     message: error.message
//   });
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//   console.log(`🚀 Server running on http://localhost:${PORT}`);
//   console.log(`📁 File uploads: http://localhost:${PORT}/uploads`);
//   console.log(`👤 Profile routes: http://localhost:${PORT}/api/user/profile`);
//   console.log(`🔗 Connection routes: http://localhost:${PORT}/api/connections`);
//   console.log(`🚫 Block routes: http://localhost:${PORT}/api/block`);
//   console.log(`❤️ Health: http://localhost:${PORT}/api/health`);
// });





















































require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not defined in environment variables');
  process.exit(1);
}

console.log('🔗 Connecting to MongoDB...');

mongoose.connect(MONGODB_URI)
.then(() => {
  console.log('✅ MongoDB Connected Successfully!');
  console.log('📊 Database:', mongoose.connection.name);
})
.catch((error) => {
  console.error('❌ MongoDB Connection Failed:', error.message);
  process.exit(1);
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Allow images and videos
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image and video files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// User Schema (Updated with profile fields)
const userSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    lowercase: true
  },
  password: { 
    type: String, 
    required: true 
  },
  firstName: {
    type: String,
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  avatar: { 
    type: String, 
    default: '/uploads/avatars/default-avatar.png' 
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    trim: true
  },
  gender: {
    type: String,
    enum: {
      values: ['male', 'female', 'other', 'prefer-not-to-say'],
      message: 'Gender must be male, female, other, or prefer-not-to-say'
    },
    trim: true
  },
  status: {
    type: String,
    enum: {
      values: ['online', 'away', 'busy', 'offline'],
      message: 'Status must be online, away, busy, or offline'
    },
    default: 'online'
  },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now }
}, { 
  timestamps: true 
});

const User = mongoose.model('User', userSchema);

// Message Schema (Updated for files)
const messageSchema = new mongoose.Schema({
  sender: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  receiver: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  content: { 
    type: String, 
    required: function() { return !this.file; }
  },
  file: {
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  },
  isRead: { 
    type: Boolean, 
    default: false 
  }
});

const Message = mongoose.model('Message', messageSchema);

// Connection Schema
const connectionSchema = new mongoose.Schema({
  user1: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  user2: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'blocked'],
    default: 'accepted' // For simplicity, auto-accept connections
  },
  connectedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Add indexes for better performance
connectionSchema.index({ user1: 1, user2: 1 });
connectionSchema.index({ user1: 1, status: 1 });
connectionSchema.index({ user2: 1, status: 1 });

const Connection = mongoose.model('Connection', connectionSchema);

// BlockedUser Schema
const blockedUserSchema = new mongoose.Schema({
  blocker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  blocked: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reason: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure unique blocker-blocked combination
blockedUserSchema.index({ blocker: 1, blocked: 1 }, { unique: true });

const BlockedUser = mongoose.model('BlockedUser', blockedUserSchema);

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      success: false,
      message: 'Access token required' 
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ 
        success: false,
        message: 'Invalid token' 
      });
    }
    req.userId = decoded.userId;
    next();
  });
};

// Create uploads/avatars directory if it doesn't exist
const avatarsDir = path.join(__dirname, 'uploads', 'avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, avatarsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const avatarFileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB limit for avatars
  }
});

// ==================== ROUTES ====================

// Root route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Loopixs Chat API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/api/health',
      register: 'POST /api/register',
      login: 'POST /api/login',
      users: 'GET /api/users',
      messages: 'GET /api/messages/:userId',
      sendMessage: 'POST /api/messages',
      connections: '/api/connections',
      block: '/api/block',
      profile: '/api/user/profile'
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    message: 'Server is running',
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    timestamp: new Date().toISOString()
  });
});

// Register
app.post('/api/register', async (req, res) => {
  try {
    console.log('📝 Registration attempt:', req.body);
    
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'All fields are required' 
      });
    }

    // Username validation
    if (username.length < 4) {
      return res.status(400).json({ 
        success: false,
        message: 'Username must be at least 4 characters long' 
      });
    }

    // Password validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ 
        success: false,
        message: 'Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number' 
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false,
        message: 'Please enter a valid email address' 
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({ 
      $or: [
        { email: email.toLowerCase().trim() }, 
        { username: username.trim() }
      ] 
    });

    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: 'User already exists with this email or username' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = new User({
      username: username.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=random&color=fff`
    });

    await user.save();
    console.log('✅ User registered:', user.username);

    // Generate token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        firstName: user.firstName,
        lastName: user.lastName,
        bio: user.bio,
        gender: user.gender,
        status: user.status,
        isOnline: user.isOnline
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during registration',
      error: error.message 
    });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    console.log('🔐 Login attempt:', req.body);
    
    const { login, password } = req.body;

    if (!login || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Username/Email and password are required' 
      });
    }

    // Find user by email OR username
    const user = await User.findOne({ 
      $or: [
        { email: login.toLowerCase().trim() },
        { username: login.trim() }
      ]
    });
    
    if (!user) {
      console.log('❌ User not found:', login);
      return res.status(400).json({ 
        success: false,
        message: 'Invalid username/email or password' 
      });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      console.log('❌ Invalid password for:', login);
      return res.status(400).json({ 
        success: false,
        message: 'Invalid username/email or password' 
      });
    }

    // Update online status
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    // Generate token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ Login successful:', user.username);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        firstName: user.firstName,
        lastName: user.lastName,
        bio: user.bio,
        gender: user.gender,
        status: user.status,
        isOnline: user.isOnline
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login',
      error: error.message 
    });
  }
});

// Get all users (Updated with block status)
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.userId } })
      .select('username email avatar firstName lastName bio gender status isOnline lastSeen')
      .sort({ isOnline: -1, username: 1 });

    // Get blocked users for current user
    const blockedUsers = await BlockedUser.find({ 
      blocker: req.userId 
    }).select('blocked');

    const blockedUserIds = blockedUsers.map(b => b.blocked.toString());

    // Add block status to each user
    const usersWithBlockStatus = users.map(user => {
      const userObj = user.toObject();
      userObj.isBlockedByYou = blockedUserIds.includes(user._id.toString());
      return userObj;
    });

    res.json({
      success: true,
      data: usersWithBlockStatus
    });
  } catch (error) {
    console.error('❌ Get users error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error',
      error: error.message 
    });
  }
});

// Get messages between users (Updated with block check)
app.get('/api/messages/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log('📨 Getting messages between:', req.userId, 'and', userId);

    // Check block status first
    const blockCheck = await BlockedUser.findOne({
      $or: [
        { blocker: req.userId, blocked: userId },
        { blocker: userId, blocked: req.userId }
      ]
    });

    if (blockCheck) {
      // Return empty messages if blocked
      return res.json({
        success: true,
        data: [],
        blocked: true,
        direction: blockCheck.blocker.toString() === req.userId ? 
          'you_blocked' : 'they_blocked'
      });
    }

    const messages = await Message.find({
      $or: [
        { sender: req.userId, receiver: userId },
        { sender: userId, receiver: req.userId }
      ]
    })
    .populate('sender', 'username avatar firstName lastName')
    .populate('receiver', 'username avatar firstName lastName')
    .sort({ timestamp: 1 });

    console.log(`📩 Found ${messages.length} messages`);

    res.json({
      success: true,
      data: messages,
      blocked: false
    });
  } catch (error) {
    console.error('❌ Get messages error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error',
      error: error.message 
    });
  }
});

// Send message (Updated with block check)
app.post('/api/messages', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const file = req.file;

    console.log('📤 Sending message:', {
      from: req.userId,
      to: receiverId,
      content: content,
      file: file ? file.filename : 'none'
    });

    if (!receiverId || (!content && !file)) {
      return res.status(400).json({ 
        success: false,
        message: 'Receiver ID and content or file are required' 
      });
    }

    // Check if receiver exists
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ 
        success: false,
        message: 'Receiver not found' 
      });
    }

    // Check block status before sending message
    const blockCheck = await BlockedUser.findOne({
      $or: [
        { blocker: req.userId, blocked: receiverId },
        { blocker: receiverId, blocked: req.userId }
      ]
    });

    if (blockCheck) {
      const direction = blockCheck.blocker.toString() === req.userId ? 
        'You have blocked this user' : 'This user has blocked you';
      
      return res.status(403).json({ 
        success: false,
        message: `Cannot send message. ${direction}.`
      });
    }

    const messageData = {
      sender: req.userId,
      receiver: receiverId,
      content: content || '',
    };

    // Add file info if file was uploaded
    if (file) {
      messageData.file = {
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        url: `/uploads/${file.filename}`
      };
    }

    const message = new Message(messageData);
    await message.save();

    console.log('✅ Message saved to DB:', message._id);

    // Populate the message with user data
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar firstName lastName')
      .populate('receiver', 'username avatar firstName lastName');

    res.status(201).json({
      success: true,
      data: populatedMessage
    });

  } catch (error) {
    console.error('❌ Send message error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error',
      error: error.message 
    });
  }
});

// CONNECTION ROUTES

// @route   POST /api/connections/connect
// @desc    Create a connection between users
// @access  Private
app.post('/api/connections/connect', authenticateToken, async (req, res) => {
  try {
    const { targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({
        success: false,
        message: 'Target user ID is required'
      });
    }

    // Check if users are the same
    if (req.userId === targetUserId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot connect with yourself'
      });
    }

    // Check if connection already exists
    const existingConnection = await Connection.findOne({
      $or: [
        { user1: req.userId, user2: targetUserId },
        { user1: targetUserId, user2: req.userId }
      ]
    });

    if (existingConnection) {
      return res.status(400).json({
        success: false,
        message: 'Connection already exists'
      });
    }

    // Check if target user exists
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Target user not found'
      });
    }

    // Create connection
    const connection = new Connection({
      user1: req.userId,
      user2: targetUserId,
      status: 'accepted'
    });

    await connection.save();

    // Populate the connection with user data
    const populatedConnection = await Connection.findById(connection._id)
      .populate('user1', 'username avatar firstName lastName isOnline')
      .populate('user2', 'username avatar firstName lastName isOnline');

    res.status(201).json({
      success: true,
      message: 'Connection established successfully',
      data: populatedConnection
    });

  } catch (error) {
    console.error('Error creating connection:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/connections/user/:userId
// @desc    Get all connections for a user
// @access  Private
app.get('/api/connections/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const connections = await Connection.find({
      $or: [
        { user1: userId, status: 'accepted' },
        { user2: userId, status: 'accepted' }
      ]
    })
    .populate('user1', 'username avatar firstName lastName isOnline lastSeen')
    .populate('user2', 'username avatar firstName lastName isOnline lastSeen')
    .sort({ connectedAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await Connection.countDocuments({
      $or: [
        { user1: userId, status: 'accepted' },
        { user2: userId, status: 'accepted' }
      ]
    });

    // Extract the other user from each connection
    const connectedUsers = connections.map(connection => {
      const otherUser = connection.user1._id.toString() === userId ? connection.user2 : connection.user1;
      return {
        ...otherUser.toObject(),
        connectedAt: connection.connectedAt,
        connectionId: connection._id
      };
    });

    res.json({
      success: true,
      data: connectedUsers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching connections:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/connections/check/:targetUserId
// @desc    Check if connection exists between users
// @access  Private
app.get('/api/connections/check/:targetUserId', authenticateToken, async (req, res) => {
  try {
    const { targetUserId } = req.params;

    const connection = await Connection.findOne({
      $or: [
        { user1: req.userId, user2: targetUserId, status: 'accepted' },
        { user1: targetUserId, user2: req.userId, status: 'accepted' }
      ]
    });

    res.json({
      success: true,
      data: {
        isConnected: !!connection,
        connection: connection
      }
    });

  } catch (error) {
    console.error('Error checking connection:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/connections/:connectionId
// @desc    Remove a connection
// @access  Private
app.delete('/api/connections/:connectionId', authenticateToken, async (req, res) => {
  try {
    const { connectionId } = req.params;

    const connection = await Connection.findOne({
      _id: connectionId,
      $or: [
        { user1: req.userId },
        { user2: req.userId }
      ]
    });

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: 'Connection not found'
      });
    }

    await Connection.findByIdAndDelete(connectionId);

    res.json({
      success: true,
      message: 'Connection removed successfully'
    });

  } catch (error) {
    console.error('Error removing connection:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/connections/user/:targetUserId
// @desc    Remove connection by target user ID (more intuitive)
// @access  Private
app.delete('/api/connections/user/:targetUserId', authenticateToken, async (req, res) => {
  try {
    const { targetUserId } = req.params;

    const connection = await Connection.findOneAndDelete({
      $or: [
        { user1: req.userId, user2: targetUserId },
        { user1: targetUserId, user2: req.userId }
      ]
    });

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: 'Connection not found'
      });
    }

    res.json({
      success: true,
      message: 'Connection removed successfully'
    });

  } catch (error) {
    console.error('Error removing connection:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/connections/status/:targetUserId
// @desc    Get detailed connection status between users
// @access  Private
app.get('/api/connections/status/:targetUserId', authenticateToken, async (req, res) => {
  try {
    const { targetUserId } = req.params;

    const connection = await Connection.findOne({
      $or: [
        { user1: req.userId, user2: targetUserId },
        { user1: targetUserId, user2: req.userId }
      ]
    });

    let status = 'not_connected';
    if (connection) {
      status = connection.status;
      if (connection.status === 'accepted') {
        status = 'connected';
      }
    }

    res.json({
      success: true,
      data: {
        status,
        connection
      }
    });

  } catch (error) {
    console.error('Error checking connection status:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// BLOCK USER ROUTES

// @route   POST /api/block/block
// @desc    Block a user
// @access  Private
app.post('/api/block/block', authenticateToken, async (req, res) => {
  try {
    const { blockedId, reason } = req.body;
    const blockerId = req.userId;

    if (!blockedId) {
      return res.status(400).json({
        success: false,
        message: 'Blocked user ID is required'
      });
    }

    if (blockerId === blockedId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot block yourself'
      });
    }

    // Check if user exists
    const userToBlock = await User.findById(blockedId);
    if (!userToBlock) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already blocked
    const existingBlock = await BlockedUser.findOne({
      blocker: blockerId,
      blocked: blockedId
    });

    if (existingBlock) {
      return res.status(400).json({
        success: false,
        message: 'User is already blocked'
      });
    }

    // Create block
    const blockedUser = new BlockedUser({
      blocker: blockerId,
      blocked: blockedId,
      reason: reason || ''
    });

    await blockedUser.save();

    // Populate the blocked user info for response
    await blockedUser.populate('blocked', 'username email avatar isOnline');

    res.status(200).json({
      success: true,
      message: 'User blocked successfully',
      data: blockedUser
    });

  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while blocking user'
    });
  }
});

// @route   POST /api/block/unblock
// @desc    Unblock a user
// @access  Private
app.post('/api/block/unblock', authenticateToken, async (req, res) => {
  try {
    const { blockedId } = req.body;
    const blockerId = req.userId;

    if (!blockedId) {
      return res.status(400).json({
        success: false,
        message: 'Blocked user ID is required'
      });
    }

    const result = await BlockedUser.findOneAndDelete({
      blocker: blockerId,
      blocked: blockedId
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'User is not blocked'
      });
    }

    res.status(200).json({
      success: true,
      message: 'User unblocked successfully'
    });

  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while unblocking user'
    });
  }
});

// @route   GET /api/block/blocked-users
// @desc    Get blocked users list
// @access  Private
app.get('/api/block/blocked-users', authenticateToken, async (req, res) => {
  try {
    const blockerId = req.userId;

    const blockedUsers = await BlockedUser.find({ blocker: blockerId })
      .populate('blocked', 'username email avatar firstName lastName isOnline lastSeen status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: blockedUsers
    });

  } catch (error) {
    console.error('Get blocked users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching blocked users'
    });
  }
});

// @route   GET /api/block/check-block-status/:userId
// @desc    Check if user is blocked
// @access  Private
app.get('/api/block/check-block-status/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;

    const isBlocked = await BlockedUser.findOne({
      $or: [
        { blocker: currentUserId, blocked: userId },
        { blocker: userId, blocked: currentUserId }
      ]
    });

    res.status(200).json({
      success: true,
      data: {
        isBlocked: !!isBlocked,
        direction: isBlocked ? 
          (isBlocked.blocker.toString() === currentUserId ? 'you_blocked' : 'they_blocked') 
          : null
      }
    });

  } catch (error) {
    console.error('Check block status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while checking block status'
    });
  }
});

// PROFILE ROUTES

// Get user profile
app.get('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get user profile with block status
app.get('/api/user/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('username email avatar firstName lastName bio gender status isOnline lastSeen');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check block status in both directions
    const blockStatus = await BlockedUser.findOne({
      $or: [
        { blocker: req.userId, blocked: userId },
        { blocker: userId, blocked: req.userId }
      ]
    });

    const userData = user.toObject();
    if (blockStatus) {
      userData.blockStatus = {
        isBlocked: true,
        direction: blockStatus.blocker.toString() === req.userId ? 
          'you_blocked' : 'they_blocked'
      };
    } else {
      userData.blockStatus = {
        isBlocked: false,
        direction: null
      };
    }

    res.json({
      success: true,
      data: userData
    });
  } catch (error) {
    console.error('❌ Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Update user profile
app.put('/api/user/profile', authenticateToken, avatarUpload.single('avatar'), async (req, res) => {
  try {
    // Only allow specific fields to be updated
    const allowedFields = ['firstName', 'lastName', 'bio', 'gender'];
    const updates = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update allowed fields
    Object.keys(updates).forEach(key => {
      user[key] = updates[key];
    });

    // Handle avatar upload
    if (req.file) {
      // Delete old avatar if it exists and is not the default
      if (user.avatar && !user.avatar.includes('default-avatar') && !user.avatar.includes('ui-avatars.com')) {
        const oldAvatarPath = path.join(__dirname, user.avatar);
        if (fs.existsSync(oldAvatarPath)) {
          fs.unlinkSync(oldAvatarPath);
        }
      }
      
      // Set new avatar path
      user.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    // Handle avatar removal
    if (req.body.avatar === '' || req.body.removeAvatar === 'true') {
      if (user.avatar && !user.avatar.includes('default-avatar') && !user.avatar.includes('ui-avatars.com')) {
        const oldAvatarPath = path.join(__dirname, user.avatar);
        if (fs.existsSync(oldAvatarPath)) {
          fs.unlinkSync(oldAvatarPath);
        }
      }
      user.avatar = '/uploads/avatars/default-avatar.png';
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });

  } catch (error) {
    console.error('❌ Update profile error:', error);
    
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File too large. Maximum size is 2MB.'
        });
      }
    }

    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Update user status
app.put('/api/user/status', authenticateToken, async (req, res) => {
  try {
    const { status, isOnline } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (status) {
      user.status = status;
    }

    if (isOnline !== undefined) {
      user.isOnline = isOnline;
      if (!isOnline) {
        user.lastSeen = new Date();
      }
    }

    await user.save();

    res.json({
      success: true,
      message: 'Status updated successfully',
      data: {
        status: user.status,
        isOnline: user.isOnline,
        lastSeen: user.lastSeen
      }
    });

  } catch (error) {
    console.error('❌ Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Search users
app.get('/api/user/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.json({
        success: true,
        data: []
      });
    }

    const users = await User.find({
      $and: [
        { _id: { $ne: req.userId } }, // Exclude current user
        {
          $or: [
            { username: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } },
            { firstName: { $regex: q, $options: 'i' } },
            { lastName: { $regex: q, $options: 'i' } }
          ]
        }
      ]
    }).select('username email avatar firstName lastName status isOnline');

    res.json({
      success: true,
      data: users
    });

  } catch (error) {
    console.error('❌ Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Forgot Password
app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: 'Email is required' 
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = jwt.sign(
      { userId: user._id, type: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // For demo purposes, return the reset token
    console.log(`📧 Password reset token for ${user.email}: ${resetToken}`);
    
    res.json({
      success: true,
      message: 'If the email exists, a password reset link has been sent',
      resetToken: resetToken,
      demoNote: 'In production, this token would be sent via email'
    });

  } catch (error) {
    console.error('❌ Forgot password error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during password reset request',
      error: error.message 
    });
  }
});

// Reset Password
app.post('/api/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ 
        success: false,
        message: 'Token and new password are required' 
      });
    }

    // Verify reset token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired reset token' 
      });
    }

    // Check if token is a password reset token
    if (decoded.type !== 'password_reset') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid reset token' 
      });
    }

    // Password validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({ 
        success: false,
        message: 'Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number' 
      });
    }

    // Find user and update password
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedPassword;
    await user.save();

    console.log(`✅ Password reset successful for user: ${user.email}`);

    res.json({
      success: true,
      message: 'Password has been reset successfully'
    });

  } catch (error) {
    console.error('❌ Reset password error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during password reset',
      error: error.message 
    });
  }
});

// Verify Reset Token
app.post('/api/verify-reset-token', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ 
        success: false,
        message: 'Token is required' 
      });
    }

    // Verify reset token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired reset token' 
      });
    }

    // Check if token is a password reset token
    if (decoded.type !== 'password_reset') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid reset token' 
      });
    }

    // Check if user exists
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }

    res.json({
      success: true,
      message: 'Reset token is valid',
      email: user.email
    });

  } catch (error) {
    console.error('❌ Verify token error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during token verification',
      error: error.message 
    });
  }
});

// 404 handler - must be before error handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    tip: 'Check the API documentation at / for available endpoints'
  });
});

// Error handling middleware for multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB.'
      });
    }
  }
  res.status(500).json({
    success: false,
    message: error.message
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Root: http://localhost:${PORT}/`);
  console.log(`📁 File uploads: http://localhost:${PORT}/uploads`);
  console.log(`👤 Profile routes: http://localhost:${PORT}/api/user/profile`);
  console.log(`🔗 Connection routes: http://localhost:${PORT}/api/connections`);
  console.log(`🚫 Block routes: http://localhost:${PORT}/api/block`);
  console.log(`❤️ Health: http://localhost:${PORT}/api/health`);
});