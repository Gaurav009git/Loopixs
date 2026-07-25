const Message = require('../models/Message');
const BlockedUser = require('../models/BlockedUser');
const User = require('../models/User');

// Send a message
exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, content, file } = req.body;
    const senderId = req.user.id;

    // Validate required fields
    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: 'Receiver ID is required'
      });
    }

    if (!content && !file) {
      return res.status(400).json({
        success: false,
        message: 'Message content or file is required'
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

    // Check block status in both directions
    const blockCheck = await BlockedUser.findOne({
      $or: [
        { blocker: senderId, blocked: receiverId },
        { blocker: receiverId, blocked: senderId }
      ]
    });

    if (blockCheck) {
      const direction = blockCheck.blocker.toString() === senderId ? 
        'You have blocked this user' : 'This user has blocked you';
      
      return res.status(403).json({
        success: false,
        message: `Cannot send message. ${direction}.`
      });
    }

    // Create message object
    const messageData = {
      sender: senderId,
      receiver: receiverId,
      content: content || '',
      isRead: false,
      timestamp: new Date()
    };

    // Handle file upload if present
    if (file) {
      // In a real implementation, you would handle file upload to cloud storage
      // For now, we'll assume file URLs are provided from the frontend
      messageData.file = {
        filename: file.filename,
        originalName: file.originalName,
        mimetype: file.mimetype,
        size: file.size,
        url: file.url
      };
    }

    const message = new Message(messageData);
    await message.save();

    // Populate sender and receiver info for response
    await message.populate('sender', 'username email avatar isOnline');
    await message.populate('receiver', 'username email avatar isOnline');

    // Emit real-time event (if using Socket.io)
    if (req.app.get('socketio')) {
      req.app.get('socketio').to(receiverId).emit('newMessage', {
        message: message,
        sender: req.user
      });
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending message'
    });
  }
};

// Get messages between two users
exports.getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Check block status
    const blockCheck = await BlockedUser.findOne({
      $or: [
        { blocker: currentUserId, blocked: userId },
        { blocker: userId, blocked: currentUserId }
      ]
    });

    if (blockCheck) {
      // Return empty messages if blocked
      return res.status(200).json({
        success: true,
        data: [],
        blocked: true,
        direction: blockCheck.blocker.toString() === currentUserId ? 
          'you_blocked' : 'they_blocked'
      });
    }

    // Get messages between two users
    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ]
    })
    .populate('sender', 'username email avatar isOnline')
    .populate('receiver', 'username email avatar isOnline')
    .sort({ timestamp: 1 });

    // Mark messages as read when fetching
    await Message.updateMany(
      {
        sender: userId,
        receiver: currentUserId,
        isRead: false
      },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      data: messages,
      blocked: false
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching messages'
    });
  }
};

// Mark messages as read
exports.markAsRead = async (req, res) => {
  try {
    const { messageIds } = req.body;
    const userId = req.user.id;

    if (!messageIds || !Array.isArray(messageIds)) {
      return res.status(400).json({
        success: false,
        message: 'Message IDs array is required'
      });
    }

    await Message.updateMany(
      {
        _id: { $in: messageIds },
        receiver: userId,
        isRead: false
      },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      message: 'Messages marked as read'
    });

  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while marking messages as read'
    });
  }
};

// Delete a message
exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own messages'
      });
    }

    // Soft delete (you can change to permanent delete if needed)
    message.deleted = true;
    await message.save();

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting message'
    });
  }
};

// Get unread message count
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const unreadCount = await Message.countDocuments({
      receiver: userId,
      isRead: false
    });

    res.status(200).json({
      success: true,
      data: {
        unreadCount
      }
    });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching unread count'
    });
  }
};

// Get recent conversations
exports.getRecentConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get unique users you've chatted with
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: userId },
            { receiver: userId }
          ],
          deleted: { $ne: true }
        }
      },
      {
        $sort: { timestamp: -1 }
      },
      {
        $group: {
          _id: {
            $cond: {
              if: { $eq: ["$sender", userId] },
              then: "$receiver",
              else: "$sender"
            }
          },
          lastMessage: { $first: "$$ROOT" },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ["$receiver", userId] },
                  { $eq: ["$isRead", false] }
                ]},
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: "$user"
      },
      {
        $project: {
          "user.password": 0,
          "user.__v": 0
        }
      },
      {
        $sort: { "lastMessage.timestamp": -1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: conversations
    });

  } catch (error) {
    console.error('Get recent conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching conversations'
    });
  }
};