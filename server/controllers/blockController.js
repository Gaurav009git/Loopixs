const BlockedUser = require('../models/BlockedUser');
const User = require('../models/User');

// Block a user
exports.blockUser = async (req, res) => {
  try {
    const { blockedId, reason } = req.body;
    const blockerId = req.user.id;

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
};

// Unblock a user
exports.unblockUser = async (req, res) => {
  try {
    const { blockedId } = req.body;
    const blockerId = req.user.id;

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
};

// Get blocked users list
exports.getBlockedUsers = async (req, res) => {
  try {
    const blockerId = req.user.id;

    const blockedUsers = await BlockedUser.find({ blocker: blockerId })
      .populate('blocked', 'username email avatar isOnline')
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
};

// Check if user is blocked
exports.checkBlockStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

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
};