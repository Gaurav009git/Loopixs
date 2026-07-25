import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create axios instance first
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('chatToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('chatToken');
      localStorage.removeItem('chatUser');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('chatToken');
};

// Now define authAPI using the api instance
export const authAPI = {
  // Authentication endpoints
  register: (userData) => api.post('/register', userData),
  login: (credentials) => api.post('/login', credentials),
  getUsers: () => api.get('/users'),
  getMessages: (userId) => api.get(`/messages/${userId}`),
  sendMessage: (messageData) => {
    // If messageData has a file, use FormData
    if (messageData.file) {
      const formData = new FormData();
      formData.append('receiverId', messageData.receiverId);
      formData.append('content', messageData.content || '');
      formData.append('file', messageData.file);
      
      return api.post('/messages', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } else {
      // Regular JSON message
      return api.post('/messages', messageData);
    }
  },
  healthCheck: () => api.get('/health'),
  forgotPassword: (email) => api.post('/forgot-password', { email }),
  resetPassword: (data) => api.post('/reset-password', data),
  verifyResetToken: (token) => api.post('/verify-reset-token', { token }),

  // Profile endpoints
  getProfile: () => api.get('/user/profile'),
  getUserProfile: (userId) => api.get(`/user/${userId}/profile`),
  
  updateProfile: (profileData) => {
    // If profileData has a file (avatar), use FormData
    if (profileData.avatar instanceof File) {
      const formData = new FormData();
      
      // Append all profile fields
      Object.keys(profileData).forEach(key => {
        if (profileData[key] !== undefined && profileData[key] !== null) {
          // For files, append as is, for others convert to string
          if (key === 'avatar') {
            formData.append(key, profileData[key]);
          } else {
            formData.append(key, String(profileData[key]));
          }
        }
      });

      return api.put('/user/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } else {
      // Regular JSON update (no file)
      return api.put('/user/profile', profileData);
    }
  },

  updatePassword: (passwordData) => {
    return api.put('/user/password', passwordData);
  },

  updateStatus: (statusData) => {
    return api.put('/user/status', statusData);
  },

  searchUsers: (query) => {
    return api.get(`/user/search?q=${encodeURIComponent(query)}`);
  },

  // Remove avatar (set to default)
  removeAvatar: () => {
    return api.put('/user/profile', { avatar: '' });
  },

  // Upload avatar only
  uploadAvatar: (avatarFile) => {
    const formData = new FormData();
    formData.append('avatar', avatarFile);
    
    return api.put('/user/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Connection endpoints
  connectUser: (targetUserId) => api.post('/connections/connect', { targetUserId }),
  getUserConnections: (userId) => api.get(`/connections/user/${userId}`),
  checkConnection: (targetUserId) => api.get(`/connections/check/${targetUserId}`),
  removeConnection: (connectionId) => api.delete(`/connections/${connectionId}`),
  removeConnectionByUser: (targetUserId) => api.delete(`/connections/user/${targetUserId}`),
  getConnectionStatus: (targetUserId) => api.get(`/connections/status/${targetUserId}`),

  // BLOCK USER ENDPOINTS (NEW)
  blockUser: (data) => api.post('/block/block', data),
  unblockUser: (data) => api.post('/block/unblock', data),
  getBlockedUsers: () => api.get('/block/blocked-users'),
  checkBlockStatus: (userId) => api.get(`/block/check-block-status/${userId}`),
};

// Utility functions for profile management
export const profileUtils = {
  // Validate image file
  validateImageFile: (file) => {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 2 * 1024 * 1024; // 2MB

    if (!validTypes.includes(file.type)) {
      throw new Error('Please select a valid image file (JPEG, PNG, GIF, WebP)');
    }

    if (file.size > maxSize) {
      throw new Error('Image size must be less than 2MB');
    }

    return true;
  },

  // Validate message file (images and videos)
  validateMessageFile: (file) => {
    const validTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/mpeg', 'video/ogg', 'video/webm', 'video/quicktime'
    ];
    const maxSize = 50 * 1024 * 1024; // 50MB

    if (!validTypes.includes(file.type)) {
      throw new Error('Please select a valid image or video file');
    }

    if (file.size > maxSize) {
      throw new Error('File size must be less than 50MB');
    }

    return true;
  },

  // Create image preview
  createImagePreview: (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  },

  // Format file size
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  // Get default avatar URL
  getDefaultAvatar: () => {
    return 'http://localhost:5000/uploads/avatars/default-avatar.png';
  },

  // Format timestamp for messages
  formatMessageTime: (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  },

  // Get user status color
  getUserStatusColor: (status, isOnline) => {
    if (!isOnline) return '#9e9e9e'; // Gray for offline
    
    switch (status) {
      case 'online': return '#4caf50'; // Green
      case 'away': return '#ff9800'; // Orange
      case 'busy': return '#f44336'; // Red
      default: return '#4caf50'; // Green
    }
  },

  // Get user status text
  getUserStatusText: (status, isOnline) => {
    if (!isOnline) return 'Offline';
    return status.charAt(0).toUpperCase() + status.slice(1);
  }
};

// Block user utility functions
export const blockUtils = {
  // Check if user is blocked
  isUserBlocked: (blockedUsers, userId) => {
    return blockedUsers.some(block => block.blocked._id === userId);
  },

  // Get block direction text
  getBlockDirectionText: (direction) => {
    switch (direction) {
      case 'you_blocked':
        return 'You blocked this user';
      case 'they_blocked':
        return 'This user blocked you';
      default:
        return 'Not blocked';
    }
  },

  // Get block status color
  getBlockStatusColor: (isBlocked, direction) => {
    if (!isBlocked) return '#4caf50'; // Green
    
    switch (direction) {
      case 'you_blocked':
        return '#ff9800'; // Orange
      case 'they_blocked':
        return '#f44336'; // Red
      default:
        return '#9e9e9e'; // Gray
    }
  },

  // Check if messaging is allowed
  canSendMessage: (blockStatus) => {
    if (!blockStatus || !blockStatus.isBlocked) return true;
    return blockStatus.direction !== 'they_blocked';
  },

  // Get messaging restriction message
  getMessagingRestrictionMessage: (blockStatus) => {
    if (!blockStatus || !blockStatus.isBlocked) return null;
    
    switch (blockStatus.direction) {
      case 'you_blocked':
        return 'You have blocked this user. Unblock to send messages.';
      case 'they_blocked':
        return 'This user has blocked you. You cannot send messages.';
      default:
        return 'Messaging is restricted.';
    }
  }
};

// Message utility functions
export const messageUtils = {
  // Check if message has file
  hasFile: (message) => {
    return message.file && message.file.url;
  },

  // Check if message is image
  isImage: (message) => {
    return message.file && message.file.mimetype.startsWith('image/');
  },

  // Check if message is video
  isVideo: (message) => {
    return message.file && message.file.mimetype.startsWith('video/');
  },

  // Get file URL
  getFileUrl: (file) => {
    if (!file || !file.url) return null;
    
    // If it's already a full URL, return as is
    if (file.url.startsWith('http')) {
      return file.url;
    }
    
    // Otherwise, prepend the base URL
    return `http://localhost:5000${file.url}`;
  },

  // Get file type icon
  getFileTypeIcon: (mimetype) => {
    if (mimetype.startsWith('image/')) return '🖼️';
    if (mimetype.startsWith('video/')) return '🎥';
    if (mimetype.startsWith('audio/')) return '🎵';
    return '📎';
  },

  // Format message content for display
  formatMessageContent: (message) => {
    if (message.content) {
      // Simple URL detection and formatting
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      return message.content.replace(urlRegex, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    }
    return message.content || '';
  }
};

// Connection utility functions
export const connectionUtils = {
  // Check if users are connected
  areUsersConnected: (connectionStatus) => {
    return connectionStatus && connectionStatus.status === 'connected';
  },

  // Get connection status text
  getConnectionStatusText: (connectionStatus) => {
    if (!connectionStatus) return 'Not Connected';
    
    switch (connectionStatus.status) {
      case 'connected':
        return 'Connected';
      case 'pending':
        return 'Pending';
      case 'blocked':
        return 'Blocked';
      default:
        return 'Not Connected';
    }
  },

  // Get connection status color
  getConnectionStatusColor: (connectionStatus) => {
    if (!connectionStatus) return '#9e9e9e';
    
    switch (connectionStatus.status) {
      case 'connected':
        return '#4caf50';
      case 'pending':
        return '#ff9800';
      case 'blocked':
        return '#f44336';
      default:
        return '#9e9e9e';
    }
  }
};

// Error handling utility
export const errorUtils = {
  // Extract error message from API response
  getErrorMessage: (error) => {
    if (error.response && error.response.data && error.response.data.message) {
      return error.response.data.message;
    }
    
    if (error.message) {
      return error.message;
    }
    
    return 'An unexpected error occurred';
  },

  // Check if error is due to network issues
  isNetworkError: (error) => {
    return !error.response && error.message && error.message.includes('Network');
  },

  // Check if error is due to authentication
  isAuthError: (error) => {
    return error.response && error.response.status === 401;
  },

  // Handle API errors gracefully
  handleApiError: (error, defaultMessage = 'Something went wrong') => {
    console.error('API Error:', error);
    
    if (errorUtils.isNetworkError(error)) {
      return 'Network error. Please check your internet connection.';
    }
    
    if (errorUtils.isAuthError(error)) {
      // Redirect to login will be handled by interceptor
      return 'Session expired. Please login again.';
    }
    
    return errorUtils.getErrorMessage(error) || defaultMessage;
  }
};

// Local storage utilities
export const storageUtils = {
  // Save user data to localStorage
  saveUserData: (token, user) => {
    localStorage.setItem('chatToken', token);
    localStorage.setItem('chatUser', JSON.stringify(user));
  },

  // Get user data from localStorage
  getUserData: () => {
    const token = localStorage.getItem('chatToken');
    const userStr = localStorage.getItem('chatUser');
    
    if (!token || !userStr) {
      return null;
    }
    
    try {
      const user = JSON.parse(userStr);
      return { token, user };
    } catch (error) {
      console.error('Error parsing user data:', error);
      storageUtils.clearUserData();
      return null;
    }
  },

  // Clear user data from localStorage
  clearUserData: () => {
    localStorage.removeItem('chatToken');
    localStorage.removeItem('chatUser');
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const userData = storageUtils.getUserData();
    return !!userData;
  },

  // Get current user
  getCurrentUser: () => {
    const userData = storageUtils.getUserData();
    return userData ? userData.user : null;
  },

  // Update user data in localStorage
  updateUserData: (updates) => {
    const userData = storageUtils.getUserData();
    if (userData && userData.user) {
      const updatedUser = { ...userData.user, ...updates };
      storageUtils.saveUserData(userData.token, updatedUser);
      return updatedUser;
    }
    return null;
  }
};

// Export the api instance for direct use if needed
export default api;