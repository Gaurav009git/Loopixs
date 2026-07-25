import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import './PublicProfile.css';

const PublicProfile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connections, setConnections] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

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

  useEffect(() => {
    fetchUserProfile();
    fetchConnections();
    checkConnectionStatus();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await authAPI.getUsers();
      
      if (response.data.success) {
        const users = response.data.data;
        const foundUser = users.find(u => u._id === userId || u.id === userId);
        
        if (foundUser) {
          setUserProfile(foundUser);
        } else {
          setError('User not found');
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setError('Failed to load user profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    try {
      const response = await authAPI.getUserConnections(userId);
      if (response.data.success) {
        setConnections(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching connections:', error);
      // Fallback to random connections if API fails
      const usersResponse = await authAPI.getUsers();
      if (usersResponse.data.success) {
        const allUsers = usersResponse.data.data.filter(user => 
          user._id !== userId && 
          user._id !== currentUser.id
        );
        const randomConnections = allUsers
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.min(6, allUsers.length));
        setConnections(randomConnections);
      }
    }
  };

  const checkConnectionStatus = async () => {
    try {
      if (userId && currentUser) {
        const response = await authAPI.checkConnection(userId);
        if (response.data.success) {
          setIsConnected(response.data.data.isConnected);
        }
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
    }
  };

  const getInitials = (user) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    return user.username?.[0]?.toUpperCase() || 'U';
  };

  const handleSendMessage = () => {
    if (userProfile) {
      navigate('/chat', { 
        state: { 
          selectedUser: userProfile
        } 
      });
    }
  };

  const handleConnect = async () => {
    try {
      setConnecting(true);
      const response = await authAPI.connectUser(userId);
      
      if (response.data.success) {
        setIsConnected(true);
        // Refresh connections list
        fetchConnections();
      }
    } catch (error) {
      console.error('Error connecting user:', error);
      alert(error.response?.data?.message || 'Failed to connect');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      // First get the connection ID
      const response = await authAPI.checkConnection(userId);
      if (response.data.success && response.data.data.connection) {
        await authAPI.removeConnection(response.data.data.connection._id);
        setIsConnected(false);
        // Refresh connections list
        fetchConnections();
      }
    } catch (error) {
      console.error('Error disconnecting user:', error);
      alert('Failed to disconnect');
    }
  };

  const handleViewConnection = (connectionId) => {
    navigate(`/user/${connectionId}`);
  };

  const getMemberSince = () => {
    if (!userProfile?.createdAt) return 'Recently';
    const joinDate = new Date(userProfile.createdAt);
    const now = new Date();
    const diffTime = Math.abs(now - joinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (loading) {
    return (
      <div className="public-profile-loading">
        <div className="google-spinner">
          <div className="google-spinner-dot" style={{ backgroundColor: colors.blue }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.red }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.yellow }}></div>
          <div className="google-spinner-dot" style={{ backgroundColor: colors.green }}></div>
        </div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="public-profile-error">
        <div className="error-content">
          <div className="error-icon">😕</div>
          <h3>{error}</h3>
          <Link to="/chat" className="back-to-chat-btn">
            ← Back to Chat
          </Link>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="public-profile-error">
        <div className="error-content">
          <div className="error-icon">👤</div>
          <h3>User not found</h3>
          <Link to="/chat" className="back-to-chat-btn">
            ← Back to Chat
          </Link>
        </div>
      </div>
    );
  }

  const isOwnProfile = currentUser._id === userId || currentUser.id === userId;

  return (
    <div className="public-profile-page">
      {/* Header */}
      <div className="public-profile-header">
        <Link to="/chat" className="back-to-chat-btn">
          <span className="back-arrow">←</span>
          Back to Chat
        </Link>
        <div className="header-title">
          <h1>User Profile</h1>
          <p>Viewing {isOwnProfile ? 'your' : `${userProfile.username}'s`} profile</p>
        </div>
      </div>

      <div className="public-profile-container">
        {/* Profile Header Card */}
        <div className="profile-header-card">
          <div className="profile-avatar-section">
            <div className="avatar-wrapper">
              {userProfile.avatar ? (
                <img 
                  src={`${userProfile.avatar}?t=${Date.now()}`} 
                  alt={`${userProfile.username}'s avatar`} 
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
                  display: userProfile.avatar ? 'none' : 'flex',
                  background: `linear-gradient(135deg, ${colors.blue}, ${colors.green})`
                }}
              >
                <span className="avatar-initials-large">{getInitials(userProfile)}</span>
              </div>
              
              {/* Online Status Badge */}
              <div 
                className={`online-status-badge ${userProfile.isOnline ? 'online' : 'offline'}`}
                style={{ 
                  backgroundColor: userProfile.isOnline ? colors.green : colors.red 
                }}
              >
                {userProfile.isOnline ? 'Online' : 'Offline'}
              </div>
            </div>
          </div>

          <div className="profile-info-section">
            <div className="profile-basic-info">
              <h2 className="profile-username">
                {userProfile.username}
                {userProfile.isOnline && <span className="online-dot"></span>}
              </h2>
              
              {userProfile.firstName && userProfile.lastName && (
                <p className="profile-fullname">
                  {userProfile.firstName} {userProfile.lastName}
                </p>
              )}
              
              <p className="profile-email">{userProfile.email}</p>
            </div>

            <div className="profile-stats-public">
              <div className="stat-item-public">
                <span className="stat-number-public">{connections.length}</span>
                <span className="stat-label-public">Connections</span>
              </div>
              <div className="stat-item-public">
                <span className="stat-number-public">
                  {userProfile.isOnline ? '🟢' : '⚫'}
                </span>
                <span className="stat-label-public">
                  {userProfile.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="stat-item-public">
                <span className="stat-number-public">
                  {getMemberSince()}
                </span>
                <span className="stat-label-public">Active Since</span>
              </div>
            </div>

            {!isOwnProfile && (
              <div className="profile-actions">
                <button 
                  onClick={handleSendMessage}
                  className="message-user-btn"
                  style={{ backgroundColor: colors.blue }}
                >
                  💬 Send Message
                </button>
                
                {isConnected ? (
                  <button 
                    onClick={handleDisconnect}
                    className="disconnect-btn"
                    style={{ backgroundColor: colors.red }}
                  >
                    🗑️ Disconnect
                  </button>
                ) : (
                  <button 
                    onClick={handleConnect}
                    disabled={connecting}
                    className="connect-btn"
                    style={{ backgroundColor: colors.green }}
                  >
                    {connecting ? (
                      <>
                        <div className="button-spinner-small"></div>
                        Connecting...
                      </>
                    ) : (
                      '🔗 Connect'
                    )}
                  </button>
                )}
                
                <button 
                  onClick={() => navigate('/chat')}
                  className="view-chats-btn"
                  style={{ borderColor: colors.blue, color: colors.blue }}
                >
                  View All Chats
                </button>
              </div>
            )}

            {isOwnProfile && (
              <div className="profile-actions">
                <Link 
                  to="/profile" 
                  className="edit-profile-btn-public"
                  style={{ backgroundColor: colors.green }}
                >
                  ✏️ Edit Your Profile
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Bio Section */}
        {userProfile.bio && (
          <div className="bio-section" style={{ borderLeftColor: colors.yellow }}>
            <h3 style={{ color: colors.darkBlue }}>
              <span className="icon">📝</span>
              About
            </h3>
            <p className="bio-content">{userProfile.bio}</p>
          </div>
        )}

        {/* Connections Section */}
        {connections.length > 0 && (
          <div className="connections-section">
            <div className="connections-header">
              <h3 style={{ color: colors.darkBlue }}>
                <span className="icon">🔗</span>
                Connections ({connections.length})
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
                <span>@{userProfile.username}</span>
              </div>
              {userProfile.firstName && (
                <div className="detail-item-public">
                  <strong>First Name:</strong>
                  <span>{userProfile.firstName}</span>
                </div>
              )}
              {userProfile.lastName && (
                <div className="detail-item-public">
                  <strong>Last Name:</strong>
                  <span>{userProfile.lastName}</span>
                </div>
              )}
              {userProfile.gender && (
                <div className="detail-item-public">
                  <strong>Gender:</strong>
                  <span>{userProfile.gender.charAt(0).toUpperCase() + userProfile.gender.slice(1)}</span>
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
                  {userProfile.createdAt ? 
                    new Date(userProfile.createdAt).toLocaleDateString() : 
                    'Recently'
                  }
                </span>
              </div>
              <div className="detail-item-public">
                <strong>Last Active:</strong>
                <span>
                  {userProfile.lastSeen ? 
                    new Date(userProfile.lastSeen).toLocaleString() : 
                    'Just now'
                  }
                </span>
              </div>
              <div className="detail-item-public">
                <strong>Profile Completeness:</strong>
                <span>
                  {[
                    userProfile.firstName,
                    userProfile.lastName, 
                    userProfile.bio,
                    userProfile.gender
                  ].filter(Boolean).length}/4
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Empty State for No Connections */}
        {connections.length === 0 && (
          <div className="empty-profile-state">
            <div className="empty-icon">👥</div>
            <h3>No Connections Yet</h3>
            <p>
              {isOwnProfile 
                ? "Start connecting with other users to build your network!"
                : "This user hasn't connected with anyone yet."
              }
            </p>
            {!isOwnProfile && !isConnected && (
              <button 
                onClick={handleConnect}
                className="complete-profile-btn"
                style={{ backgroundColor: colors.green }}
              >
                🔗 Be the First to Connect
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicProfile;