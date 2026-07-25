import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI, blockUtils, errorUtils } from '../services/api';
import { Link } from 'react-router-dom';
import BlockUserModal from './BlockUserModal';
import './ChatDashboard.css';

const ChatDashboard = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [messageLoading, setMessageLoading] = useState(false);
  const [mobileView, setMobileView] = useState('sidebar');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [userToBlock, setUserToBlock] = useState(null);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockStatus, setBlockStatus] = useState({});
  const [blockLoading, setBlockLoading] = useState(false);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const { user, logout } = useAuth();

  // Check screen size on mount and resize
  useEffect(() => {
    const checkScreenSize = () => {
      if (window.innerWidth <= 768) {
        setMobileView(!selectedUser ? 'sidebar' : 'chat');
      } else {
        setMobileView('sidebar');
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, [selectedUser]);

  // Load users and blocked users
  useEffect(() => {
    loadUsers();
    loadBlockedUsers();
  }, []);

  // Handle auto-selection from public profile
  useEffect(() => {
    const navigationState = window.history.state;
    if (navigationState && navigationState.usr && navigationState.usr.autoSelect) {
      const userToSelect = navigationState.usr.selectedUser;
      if (userToSelect) {
        setSelectedUser(userToSelect);
        window.history.replaceState({ ...window.history.state, usr: null }, '');
      }
    }
  }, []);

  // Handle navigation from public profile
  useEffect(() => {
    const handleNavigation = () => {
      const state = window.history.state;
      if (state && state.usr && state.usr.selectedUser) {
        const userToSelect = state.usr.selectedUser;
        setSelectedUser(userToSelect);
        window.history.replaceState({ ...state, usr: null }, '');
      }
    };

    handleNavigation();
  }, []);

  // Filter users based on search term
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user => 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.firstName && user.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.lastName && user.lastName.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredUsers(filtered);
    }
  }, [searchTerm, users]);

  // Load messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      loadMessages(selectedUser._id || selectedUser.id);
      checkBlockStatus(selectedUser._id || selectedUser.id);
      if (window.innerWidth <= 768) {
        setMobileView('chat');
      }
    }
  }, [selectedUser]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const loadUsers = async () => {
    try {
      const response = await authAPI.getUsers();
      if (response.data.success) {
        setUsers(response.data.data);
        setFilteredUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBlockedUsers = async () => {
    try {
      const response = await authAPI.getBlockedUsers();
      if (response.data.success) {
        setBlockedUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error loading blocked users:', error);
    }
  };

  const checkBlockStatus = async (userId) => {
    try {
      const response = await authAPI.checkBlockStatus(userId);
      if (response.data.success) {
        setBlockStatus(prev => ({
          ...prev,
          [userId]: response.data.data
        }));
      }
    } catch (error) {
      console.error('Error checking block status:', error);
    }
  };

  const loadMessages = async (userId) => {
    try {
      setMessageLoading(true);
      const response = await authAPI.getMessages(userId);
      if (response.data.success) {
        setMessages(response.data.data);
        
        // Update block status from messages response if available
        if (response.data.blocked !== undefined) {
          setBlockStatus(prev => ({
            ...prev,
            [userId]: {
              isBlocked: response.data.blocked,
              direction: response.data.direction
            }
          }));
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setMessageLoading(false);
    }
  };

  const handleUserSelect = (userData) => {
    setSelectedUser(userData);
    if (window.innerWidth <= 768) {
      setMobileView('chat');
    }
  };

  const handleBlockUser = async (userId, reason) => {
    try {
      setBlockLoading(true);
      const response = await authAPI.blockUser({ blockedId: userId, reason });
      if (response.data.success) {
        await loadBlockedUsers();
        await checkBlockStatus(userId);
        
        // Clear messages if blocking the selected user
        if (selectedUser && (selectedUser._id === userId || selectedUser.id === userId)) {
          setMessages([]);
        }
        
        return { success: true, message: 'User blocked successfully' };
      }
    } catch (error) {
      const errorMessage = errorUtils.handleApiError(error, 'Failed to block user');
      return { success: false, message: errorMessage };
    } finally {
      setBlockLoading(false);
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      setBlockLoading(true);
      const response = await authAPI.unblockUser({ blockedId: userId });
      if (response.data.success) {
        await loadBlockedUsers();
        await checkBlockStatus(userId);
        return { success: true, message: 'User unblocked successfully' };
      }
    } catch (error) {
      const errorMessage = errorUtils.handleApiError(error, 'Failed to unblock user');
      return { success: false, message: errorMessage };
    } finally {
      setBlockLoading(false);
    }
  };

  const openBlockModal = (userData) => {
    setUserToBlock(userData);
    setBlockModalOpen(true);
  };

  const closeBlockModal = () => {
    setBlockModalOpen(false);
    setUserToBlock(null);
  };

  const isUserBlocked = (userId) => {
    return blockedUsers.some(block => block.blocked._id === userId);
  };

  const canSendMessage = (userId) => {
    const status = blockStatus[userId];
    return blockUtils.canSendMessage(status);
  };

  const getBlockRestrictionMessage = (userId) => {
    const status = blockStatus[userId];
    return blockUtils.getMessagingRestrictionMessage(status);
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !selectedUser) return;

    // Check if user is blocked
    if (!canSendMessage(selectedUser._id || selectedUser.id)) {
      const restrictionMessage = getBlockRestrictionMessage(selectedUser._id || selectedUser.id);
      alert(restrictionMessage);
      return;
    }

    const tempMessage = {
      _id: `temp-${Date.now()}`,
      sender: user,
      receiver: selectedUser,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
      file: selectedFile ? {
        filename: selectedFile.name,
        originalName: selectedFile.name,
        mimetype: selectedFile.type,
        size: selectedFile.size,
        url: URL.createObjectURL(selectedFile)
      } : null
    };

    // Add temporary message immediately for better UX
    setMessages(prev => [...prev, tempMessage]);
    setNewMessage('');
    setSelectedFile(null);
    setFilePreview(null);

    try {
      const messageData = {
        receiverId: selectedUser._id || selectedUser.id,
        content: newMessage.trim(),
        file: selectedFile
      };

      const response = await authAPI.sendMessage(messageData);
      
      if (response.data.success) {
        // Replace temporary message with real one from server
        setMessages(prev => 
          prev.map(msg => 
            msg._id === tempMessage._id ? response.data.data : msg
          )
        );
        console.log('✅ Message sent successfully');
      }
    } catch (error) {
      console.error('❌ Error sending message:', error);
      // Remove temporary message if sending failed
      setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id));
      
      const errorMessage = errorUtils.handleApiError(error, 'Failed to send message');
      alert(errorMessage);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        alert('Please select an image or video file');
        return;
      }

      // Check file size (50MB)
      if (file.size > 50 * 1024 * 1024) {
        alert('File size must be less than 50MB');
        return;
      }

      setSelectedFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setFilePreview(e.target.result);
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileButtonClick = () => {
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderFileMessage = (message) => {
    if (!message.file) return null;

    const isImage = message.file.mimetype.startsWith('image/');
    const isVideo = message.file.mimetype.startsWith('video/');
    const fileUrl = message.file.url.startsWith('blob:') 
      ? message.file.url 
      : `http://localhost:5000${message.file.url}`;

    if (isImage) {
      return (
        <div className="file-message image-message">
          <img 
            src={fileUrl} 
            alt={message.file.originalName}
            className="message-media"
            onClick={() => window.open(fileUrl, '_blank')}
          />
          <div className="file-info">
            <span className="file-name">{message.file.originalName}</span>
            <span className="file-size">{formatFileSize(message.file.size)}</span>
          </div>
        </div>
      );
    } else if (isVideo) {
      return (
        <div className="file-message video-message">
          <video 
            controls
            className="message-media"
          >
            <source src={fileUrl} type={message.file.mimetype} />
            Your browser does not support the video tag.
          </video>
          <div className="file-info">
            <span className="file-name">{message.file.originalName}</span>
            <span className="file-size">{formatFileSize(message.file.size)}</span>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderUserItem = (userData) => {
    const isBlocked = isUserBlocked(userData._id || userData.id);
    const status = blockStatus[userData._id || userData.id];
    const theyBlockedYou = status?.isBlocked && status.direction === 'they_blocked';

    return (
      <div
        key={userData._id || userData.id}
        className={`user-item ${selectedUser?._id === userData._id ? 'active' : ''} ${
          isBlocked ? 'blocked' : ''
        }`}
        onClick={() => handleUserSelect(userData)}
        tabIndex={0}
        role="button"
      >
        <Link 
          to={`/user/${userData._id || userData.id}`}
          className="user-profile-link"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="user-avatar-container">
            <img 
              src={userData.avatar || '/default-avatar.png'} 
              alt={userData.username} 
              className="user-avatar" 
            />
            {userData.isOnline && !isBlocked && <div className="online-indicator"></div>}
            {isBlocked && <div className="blocked-indicator">🚫</div>}
          </div>
        </Link>
        <div className="user-details">
          <span className="username">
            {userData.username}
            {theyBlockedYou && <span className="blocked-badge"> (Blocked You)</span>}
          </span>
          <span className={`status ${isBlocked ? 'blocked' : (userData.isOnline ? 'online' : 'offline')}`}>
            {isBlocked ? 'Blocked' : (userData.isOnline ? 'Online' : 'Offline')}
          </span>
        </div>
        <button
          className="block-user-btn"
          onClick={(e) => {
            e.stopPropagation();
            openBlockModal(userData);
          }}
          title={isBlocked ? 'Unblock user' : 'Block user'}
        >
          {isBlocked ? '🚫' : '⚙️'}
        </button>
      </div>
    );
  };

  const handleLogout = () => {
    logout();
  };

  const refreshMessages = () => {
    if (selectedUser) {
      loadMessages(selectedUser._id || selectedUser.id);
    }
  };

  const handleBackToUsers = () => {
    setSelectedUser(null);
    if (window.innerWidth <= 768) {
      setMobileView('sidebar');
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const toggleMobileView = () => {
    setMobileView(mobileView === 'sidebar' ? 'chat' : 'sidebar');
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  return (
    <div className="chat-dashboard">
      {/* Sidebar */}
      <div className={`chat-sidebar ${mobileView === 'sidebar' ? 'show' : 'hide'}`}>
        <div className="sidebar-header">
          <div className="user-info">
            <Link to="/profile" className="profile-link">
              <img 
                src={user.avatar || '/default-avatar.png'} 
                alt={user.username} 
                className="user-avatar" 
              />
            </Link>
            <div>
              <h3>{user.username}</h3>
              <span className="online-status">Online</span>
            </div>
          </div>
          <div className="header-actions">
            <Link to="/profile" className="profile-btn" title="Profile">
              👤
            </Link>
            <button 
              onClick={refreshMessages}
              className="refresh-btn"
              title="Refresh messages"
            >
              🔄
            </button>
            <button 
              onClick={handleLogout} 
              className="logout-btn"
              title="Logout"
            >
              🚪
            </button>
          </div>
        </div>

        <div className="search-container">
          <div className="search-input-wrapper">
            <input 
              type="text" 
              placeholder="Search users by name or email..." 
              className="search-input"
              value={searchTerm}
              onChange={handleSearchChange}
            />
            {searchTerm && (
              <button 
                onClick={clearSearch}
                className="clear-search-btn"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          {searchTerm && (
            <div className="search-results-info">
              Found {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>

        <div className="users-list">
          {filteredUsers.length > 0 ? (
            <>
              <div className="users-header">
                <h4>Online Users ({filteredUsers.filter(u => u.isOnline && !isUserBlocked(u._id)).length})</h4>
              </div>
              {filteredUsers
                .filter(u => u.isOnline && !isUserBlocked(u._id))
                .map(onlineUser => renderUserItem(onlineUser))}

              <div className="users-header">
                <h4>Offline Users</h4>
              </div>
              {filteredUsers
                .filter(u => !u.isOnline && !isUserBlocked(u._id))
                .map(offlineUser => renderUserItem(offlineUser))}

              {/* Blocked Users Section */}
              {filteredUsers.filter(u => isUserBlocked(u._id)).length > 0 && (
                <>
                  <div className="users-header">
                    <h4>Blocked Users ({filteredUsers.filter(u => isUserBlocked(u._id)).length})</h4>
                  </div>
                  {filteredUsers
                    .filter(u => isUserBlocked(u._id))
                    .map(blockedUser => renderUserItem(blockedUser))}
                </>
              )}
            </>
          ) : (
            <div className="no-users-found">
              <p>No users found matching "{searchTerm}"</p>
              <button onClick={clearSearch} className="clear-search-link">
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`chat-area ${mobileView === 'chat' ? 'show' : 'hide'}`}>
        {selectedUser ? (
          <>
            <div className="chat-header">
              <button 
                onClick={handleBackToUsers}
                className="back-button"
              >
                ← Back to Users
              </button>
              <div className="chat-user-info">
                <div className="user-avatar-container">
                  <img 
                    src={selectedUser.avatar || '/default-avatar.png'} 
                    alt={selectedUser.username} 
                    className="user-avatar" 
                  />
                  {selectedUser.isOnline && !isUserBlocked(selectedUser._id) && 
                    <div className="online-indicator"></div>
                  }
                  {isUserBlocked(selectedUser._id) && 
                    <div className="blocked-indicator">🚫</div>
                  }
                </div>
                <div>
                  <h3>
                    {selectedUser.username}
                    {blockStatus[selectedUser._id]?.isBlocked && 
                      blockStatus[selectedUser._id]?.direction === 'they_blocked' && 
                      <span className="blocked-badge"> (Blocked You)</span>
                    }
                  </h3>
                  <span className={`status ${
                    isUserBlocked(selectedUser._id) ? 'blocked' : 
                    (selectedUser.isOnline ? 'online' : 'offline')
                  }`}>
                    {isUserBlocked(selectedUser._id) ? 
                      'Blocked' : 
                      (selectedUser.isOnline ? 'Online' : 'Offline')
                    }
                  </span>
                </div>
              </div>
              <div className="chat-header-actions">
                <button 
                  onClick={() => openBlockModal(selectedUser)}
                  className="block-chat-btn"
                  title={isUserBlocked(selectedUser._id) ? 'Unblock user' : 'Block user'}
                >
                  {isUserBlocked(selectedUser._id) ? '🚫 Unblock' : '🚫 Block'}
                </button>
                <button 
                  onClick={refreshMessages}
                  className="refresh-btn"
                  disabled={messageLoading}
                >
                  {messageLoading ? '⏳' : '🔄'}
                </button>
              </div>
            </div>

            {/* Block Warning Message */}
            {blockStatus[selectedUser._id]?.isBlocked && (
              <div className="block-warning">
                <p>
                  {blockStatus[selectedUser._id]?.direction === 'you_blocked' 
                    ? 'You have blocked this user. Unblock to send and receive messages.'
                    : 'This user has blocked you. You cannot send messages.'
                  }
                </p>
              </div>
            )}

            <div className="messages-container">
              {messages.length === 0 ? (
                <div className="no-messages">
                  <p>
                    {blockStatus[selectedUser._id]?.isBlocked 
                      ? 'Messages are hidden due to block'
                      : 'No messages yet. Start the conversation!'
                    }
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message._id}
                    className={`message ${message.sender._id === user.id ? 'sent' : 'received'}`}
                  >
                    <img 
                      src={message.sender.avatar || '/default-avatar.png'} 
                      alt={message.sender.username} 
                      className="message-avatar" 
                    />
                    <div className="message-content">
                      {/* Render file if exists */}
                      {message.file && renderFileMessage(message)}
                      
                      {/* Render text content if exists */}
                      {message.content && <p>{message.content}</p>}
                      
                      <span className="message-time">
                        {formatTime(message.timestamp)}
                        {message.file && (
                          <span className="file-indicator">
                            {message.file.mimetype.startsWith('image/') ? ' 📷' : ' 🎥'}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* File Preview */}
            {filePreview && (
              <div className="file-preview">
                <div className="file-preview-content">
                  <img src={filePreview} alt="Preview" className="file-preview-image" />
                  <button 
                    onClick={removeSelectedFile}
                    className="remove-file-btn"
                    title="Remove file"
                  >
                    ✕
                  </button>
                </div>
                <div className="file-preview-info">
                  <span>{selectedFile.name}</span>
                  <span>{formatFileSize(selectedFile.size)}</span>
                </div>
              </div>
            )}

            {/* Message Input Container */}
            <form onSubmit={handleSendMessage} className="message-input-container">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,video/*"
                style={{ display: 'none' }}
                disabled={!canSendMessage(selectedUser._id)}
              />
              
              <button 
                type="button"
                onClick={handleFileButtonClick}
                className="file-attach-btn"
                title="Attach file"
                disabled={!canSendMessage(selectedUser._id)}
              >
                📎
              </button>

              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={
                  !canSendMessage(selectedUser._id) 
                    ? getBlockRestrictionMessage(selectedUser._id)
                    : "Type a message or attach a file..."
                }
                className="message-input"
                disabled={messageLoading || !canSendMessage(selectedUser._id)}
              />

              <button 
                type="submit" 
                className="send-btn"
                disabled={(!newMessage.trim() && !selectedFile) || messageLoading || !canSendMessage(selectedUser._id)}
              >
                <span>➤</span>
              </button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <div className="welcome-message">
              <h2>∞ Welcome to Loopixs</h2>
              <p>Select a user from the sidebar to start chatting</p>
              <div className="stats">
                <p>👤 {users.filter(u => !isUserBlocked(u._id)).length} users available</p>
                <p>🟢 {users.filter(u => u.isOnline && !isUserBlocked(u._id)).length} online now</p>
                <p>🚫 {blockedUsers.length} users blocked</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Block User Modal */}
      <BlockUserModal
        isOpen={blockModalOpen}
        onClose={closeBlockModal}
        onBlock={handleBlockUser}
        onUnblock={handleUnblockUser}
        user={userToBlock}
        isBlocked={userToBlock ? isUserBlocked(userToBlock._id || userToBlock.id) : false}
        isLoading={blockLoading}
      />
       
    </div>
  );
};

export default ChatDashboard;