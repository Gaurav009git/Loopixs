const express = require('express');
const router = express.Router();
const { blockUser, unblockUser, getBlockedUsers, checkBlockStatus } = require('../controllers/blockController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.post('/block', blockUser);
router.post('/unblock', unblockUser);
router.get('/blocked-users', getBlockedUsers);
router.get('/check-block-status/:userId', checkBlockStatus);

module.exports = router;