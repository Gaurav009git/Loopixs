import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI, profileUtils } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import './ProfilePage.css';

const ProfilePage = () => {
  const { user, updateUser, updateUserAvatar } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState({
    firstName: '',
    lastName: '',
    bio: '',
    gender: '',
    avatar: ''
  });
  
  const [isEditing, setIsEditing] = useState(false);
  const [previewAvatar, setPreviewAvatar] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [connections, setConnections] = useState([]);

  // Google Colors
  const colors = {
    blue: '#4285F4',
    red: '#EA4335',
    yellow: '#FBBC05',
    green: '#34A853',
    darkBlue: '#3367D6',
    darkRed: '#D33427',
    darkYellow: '#E6A700',
    darkGreen: '#2E8B57'
  };

  // Fetch user data and connections
  useEffect(() => {
    if (user) {
      fetchUserData();
      fetchConnections();
    }
  }, [user]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await authAPI.getProfile();
      
      if (response.data.success) {
        const userProfile = response.data.data;
        setUserData({
          firstName: userProfile.firstName || '',
          lastName: userProfile.lastName || '',
          bio: userProfile.bio || '',
          gender: userProfile.gender || '',
          avatar: userProfile.avatar || ''
        });
        setPreviewAvatar(userProfile.avatar ? `${userProfile.avatar}?t=${Date.now()}` : '');
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      showMessage('error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    try {
      const response = await authAPI.getUserConnections(user.id);
      if (response.data.success) {
        setConnections(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching connections:', error);
      // Fallback to random connections
      const usersResponse = await authAPI.getUsers();
      if (usersResponse.data.success) {
        const allUsers = usersResponse.data.data.filter(u => u._id !== user.id);
        const randomConnections = allUsers
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.min(6, allUsers.length));
        setConnections(randomConnections);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        profileUtils.validateImageFile(file);
        const previewUrl = await profileUtils.createImagePreview(file);
        setPreviewAvatar(previewUrl);
        setUserData(prev => ({
          ...prev,
          avatar: file
        }));
        showMessage('success', 'Image selected. Click Save to upload.');
      } catch (error) {
        showMessage('error', error.message);
        e.target.value = '';
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      formData.append('firstName', userData.firstName);
      formData.append('lastName', userData.lastName);
      formData.append('bio', userData.bio);
      formData.append('gender', userData.gender);
      
      if (userData.avatar instanceof File) {
        formData.append('avatar', userData.avatar);
      } else if (userData.avatar === '') {
        formData.append('removeAvatar', 'true');
      }

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      const response = await authAPI.updateProfile(formData);

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.data.success) {
        const updatedUser = {
          ...user,
          ...response.data.data
        };
        updateUser(updatedUser);
        localStorage.setItem('chatUser', JSON.stringify(updatedUser));
        
        setIsEditing(false);
        showMessage('success', 'Profile updated successfully! 🎉');
        
        setPreviewAvatar(response.data.data.avatar ? `${response.data.data.avatar}?t=${Date.now()}` : '');
        setUserData(prev => ({
          ...prev,
          avatar: response.data.data.avatar
        }));
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      const errorMessage = error.response?.data?.message || 'Error updating profile. Please try again.';
      showMessage('error', errorMessage);
      setPreviewAvatar(user?.avatar || '');
    } finally {
      setLoading(false);
      setUploadProgress(0);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    fetchUserData();
    setMessage({ type: '', text: '' });
    setPreviewAvatar(user?.avatar ? `${user.avatar}?t=${Date.now()}` : '');
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const removeAvatar = () => {
    setPreviewAvatar('');
    setUserData(prev => ({
      ...prev,
      avatar: ''
    }));
    showMessage('info', 'Avatar will be removed when you save changes');
  };

  const getInitials = () => {
    if (userData.firstName && userData.lastName) {
      return `${userData.firstName[0]}${userData.lastName[0]}`.toUpperCase();
    }
    return user?.username?.[0]?.toUpperCase() || 'U';
  };

  const handleViewConnection = (connectionId) => {
    navigate(`/user/${connectionId}`);
  };

  const getMemberSince = () => {
    if (!user?.createdAt) return 'Recently';
    const joinDate = new Date(user.createdAt);
    const now = new Date();
    const diffTime = Math.abs(now - joinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (loading && !userData.firstName) {
    return (
      <div className="profile-loading">
        <div className="google-spinner">
          <div className="google-spinner-dot" style={{ backgroundColor: colors.blue }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.red }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.yellow }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.green }}></div>
        </div>
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* Header */}
      <div className="profile-header-section">
        <Link to="/chat" className="back-to-chat-btn">
          <span className="back-arrow">←</span>
          Back to Chat
        </Link>
        <div className="header-title">
          <h1>My Profile</h1>
          <p>Manage your personal information and connections</p>
        </div>
      </div>

      <div className="profile-container">
        {/* Status Message */}
        {message.text && (
          <div className={`message ${message.type}`} style={{ 
            backgroundColor: message.type === 'success' ? '#E6F4EA' : 
                           message.type === 'error' ? '#FCE8E6' : '#E8F0FE',
            color: message.type === 'success' ? colors.darkGreen : 
                  message.type === 'error' ? colors.darkRed : colors.darkBlue,
            borderColor: message.type === 'success' ? colors.green : 
                        message.type === 'error' ? colors.red : colors.blue
          }}>
            <span>{message.text}</span>
          </div>
        )}

        {/* Upload Progress */}
        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="upload-progress">
            <div 
              className="progress-bar" 
              style={{ 
                width: `${uploadProgress}%`,
                background: `linear-gradient(90deg, ${colors.blue}, ${colors.green})`
              }}
            >
              Uploading... {uploadProgress}%
            </div>
          </div>
        )}

        {/* Profile Header Card */}
        <div className="profile-header-card">
          <div className="profile-avatar-section">
            <div className="avatar-wrapper">
              {previewAvatar || userData.avatar ? (
                <img 
                  src={previewAvatar || userData.avatar} 
                  alt="Profile Avatar" 
                  className="profile-avatar-large"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div 
                className="avatar-placeholder-large"
                style={{ 
                  display: (previewAvatar || userData.avatar) ? 'none' : 'flex',
                  background: `linear-gradient(135deg, ${colors.blue}, ${colors.green})`
                }}
              >
                <span className="avatar-initials-large">{getInitials()}</span>
              </div>
              
              {/* Online Status Badge */}
              <div 
                className="online-status-badge online"
                style={{ backgroundColor: colors.green }}
              >
                Online
              </div>

              {/* Edit Avatar Button */}
              {isEditing && (
                <div className="avatar-edit-overlay">
                  <div className="avatar-edit-buttons">
                    <div className="avatar-upload-wrapper">
                      <input
                        type="file"
                        id="avatar-upload"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="avatar-input"
                      />
                      <label 
                        htmlFor="avatar-upload" 
                        className="avatar-upload-btn"
                      >
                        📷 Change
                      </label>
                    </div>
                    {(previewAvatar || userData.avatar) && (
                      <button 
                        type="button"
                        onClick={removeAvatar}
                        className="avatar-remove-btn"
                      >
                        🗑️ Remove
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="profile-info-section">
            <div className="profile-basic-info">
              <h2 className="profile-username">
                {user?.username}
                <span className="online-dot"></span>
              </h2>
              
              {userData.firstName && userData.lastName && (
                <p className="profile-fullname">
                  {userData.firstName} {userData.lastName}
                </p>
              )}
              
              <p className="profile-email">{user?.email}</p>
            </div>

            <div className="profile-stats-public">
              <div className="stat-item-public">
                <span className="stat-number-public">{connections.length}</span>
                <span className="stat-label-public">Connections</span>
              </div>
              <div className="stat-item-public">
                <span className="stat-number-public">🟢</span>
                <span className="stat-label-public">Online</span>
              </div>
              <div className="stat-item-public">
                <span className="stat-number-public">
                  {getMemberSince()}
                </span>
                <span className="stat-label-public">Active Since</span>
              </div>
            </div>

            <div className="profile-actions">
              {!isEditing ? (
                <button 
                  onClick={() => setIsEditing(true)}
                  className="edit-profile-btn-public"
                  style={{ backgroundColor: colors.blue }}
                >
                  ✏️ Edit Profile
                </button>
              ) : (
                <div className="edit-mode-actions">
                  <button 
                    type="button" 
                    className="cancel-edit-btn"
                    onClick={handleCancel}
                    disabled={loading}
                    style={{ backgroundColor: colors.red }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="save-profile-btn"
                    style={{ backgroundColor: colors.green }}
                  >
                    {loading ? (
                      <>
                        <div className="button-spinner-small"></div>
                        Saving...
                      </>
                    ) : (
                      '💾 Save Changes'
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Edit Form Section */}
        {isEditing && (
          <div className="edit-form-section">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="firstName" style={{ color: colors.darkBlue }}>
                  <span className="field-icon">👤</span>
                  First Name
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={userData.firstName}
                  onChange={handleInputChange}
                  placeholder="Enter your first name"
                  style={{ borderColor: colors.blue }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lastName" style={{ color: colors.darkBlue }}>
                  <span className="field-icon">👤</span>
                  Last Name
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={userData.lastName}
                  onChange={handleInputChange}
                  placeholder="Enter your last name"
                  style={{ borderColor: colors.blue }}
                />
              </div>

              <div className="form-group full-width">
                <label htmlFor="gender" style={{ color: colors.darkBlue }}>
                  <span className="field-icon">⚧</span>
                  Gender
                </label>
                <select
                  id="gender"
                  name="gender"
                  value={userData.gender}
                  onChange={handleInputChange}
                  style={{ borderColor: colors.blue }}
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label htmlFor="bio" style={{ color: colors.darkBlue }}>
                  <span className="field-icon">📝</span>
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  value={userData.bio}
                  onChange={handleInputChange}
                  rows="4"
                  placeholder="Tell us something about yourself..."
                  maxLength="500"
                  style={{ borderColor: colors.blue }}
                />
                <div className="char-count" style={{ color: colors.darkBlue }}>
                  {userData.bio.length}/500 characters
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bio Section (View Mode) */}
        {!isEditing && userData.bio && (
          <div className="bio-section" style={{ borderLeftColor: colors.yellow }}>
            <h3 style={{ color: colors.darkBlue }}>
              <span className="icon">📝</span>
              About Me
            </h3>
            <p className="bio-content">{userData.bio}</p>
          </div>
        )}

        {/* Connections Section */}
        {connections.length > 0 && (
          <div className="connections-section">
            <div className="connections-header">
              <h3 style={{ color: colors.darkBlue }}>
                <span className="icon">🔗</span>
                My Connections ({connections.length})
              </h3>
              <button 
                className="refresh-connections-btn"
                onClick={fetchConnections}
                style={{ color: colors.blue }}
                title="Refresh connections"
              >
                🔄
              </button>
            </div>
            <div className="connections-grid">
              {connections.map((connection) => (
                <div 
                  key={connection._id || connection.id}
                  className="connection-card"
                  onClick={() => handleViewConnection(connection._id || connection.id)}
                >
                  <div className="connection-avatar">
                    {connection.avatar ? (
                      <img 
                        src={connection.avatar} 
                        alt={connection.username}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div 
                      className="connection-avatar-placeholder"
                      style={{ 
                        display: connection.avatar ? 'none' : 'flex',
                        background: `linear-gradient(135deg, ${colors.blue}, ${colors.green})`
                      }}
                    >
                      <span>{connection.username[0]?.toUpperCase()}</span>
                    </div>
                    <div 
                      className={`connection-status ${connection.isOnline ? 'online' : 'offline'}`}
                      style={{ 
                        backgroundColor: connection.isOnline ? colors.green : colors.red 
                      }}
                    ></div>
                  </div>
                  <div className="connection-info">
                    <span className="connection-username">{connection.username}</span>
                    <span className="connection-status-text">
                      {connection.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profile Details */}
        <div className="profile-details-grid">
          <div className="detail-card" style={{ borderTopColor: colors.blue }}>
            <h4 style={{ color: colors.blue }}>
              <span className="icon">👤</span>
              Personal Info
            </h4>
            <div className="detail-items">
              <div className="detail-item-public">
                <strong>Username:</strong>
                <span>@{user?.username}</span>
              </div>
              {userData.firstName && (
                <div className="detail-item-public">
                  <strong>First Name:</strong>
                  <span>{userData.firstName}</span>
                </div>
              )}
              {userData.lastName && (
                <div className="detail-item-public">
                  <strong>Last Name:</strong>
                  <span>{userData.lastName}</span>
                </div>
              )}
              {userData.gender && (
                <div className="detail-item-public">
                  <strong>Gender:</strong>
                  <span>{userData.gender.charAt(0).toUpperCase() + userData.gender.slice(1)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-card" style={{ borderTopColor: colors.green }}>
            <h4 style={{ color: colors.green }}>
              <span className="icon">📊</span>
              Profile Stats
            </h4>
            <div className="detail-items">
              <div className="detail-item-public">
                <strong>Account Created:</strong>
                <span>
                  {user?.createdAt ? 
                    new Date(user.createdAt).toLocaleDateString() : 
                    'Recently'
                  }
                </span>
              </div>
              <div className="detail-item-public">
                <strong>Last Active:</strong>
                <span>Just now</span>
              </div>
              <div className="detail-item-public">
                <strong>Profile Completeness:</strong>
                <span>
                  {[
                    userData.firstName,
                    userData.lastName, 
                    userData.bio,
                    userData.gender
                  ].filter(Boolean).length}/4
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Empty State for No Connections */}
        {connections.length === 0 && !isEditing && (
          <div className="empty-profile-state">
            <div className="empty-icon">👥</div>
            <h3>No Connections Yet</h3>
            <p>Start chatting with other users to build your network!</p>
            <Link 
              to="/chat" 
              className="complete-profile-btn"
              style={{ backgroundColor: colors.blue }}
            >
              💬 Start Chatting
            </Link>
          </div>
        )}

        {/* Empty State for No Bio */}
        {!isEditing && !userData.bio && !userData.firstName && !userData.lastName && !userData.gender && (
          <div className="empty-profile-state">
            <div className="empty-icon">📄</div>
            <h3>Complete Your Profile</h3>
            <p>Add personal information to make your profile stand out!</p>
            <button 
              onClick={() => setIsEditing(true)}
              className="complete-profile-btn"
              style={{ backgroundColor: colors.green }}
            >
              ✏️ Complete Profile
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;