const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMessages,
  markAsRead,
  deleteMessage,
  getUnreadCount,
  getRecentConversations
} = require('../controllers/messageController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.post('/send', sendMessage);
router.get('/:userId', getMessages);
router.post('/mark-read', markAsRead);
router.delete('/:messageId', deleteMessage);
router.get('/unread/count', getUnreadCount);
router.get('/conversations/recent', getRecentConversations);

module.exports = router;