import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('chatUser');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Error parsing stored user:', error);
        localStorage.removeItem('chatUser');
      }
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('chatUser', JSON.stringify(userData));
    localStorage.setItem('chatToken', token);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('chatUser');
    localStorage.removeItem('chatToken');
    localStorage.removeItem('chatMessages');
  };

  // New function to update user profile data
  const updateUser = (updatedUserData) => {
    setUser(prevUser => {
      if (!prevUser) return updatedUserData;
      
      const newUser = {
        ...prevUser,
        ...updatedUserData
      };
      
      // Update localStorage to persist changes
      localStorage.setItem('chatUser', JSON.stringify(newUser));
      
      return newUser;
    });
  };

  // Function to update specific user fields
  const updateUserField = (field, value) => {
    setUser(prevUser => {
      if (!prevUser) return prevUser;
      
      const newUser = {
        ...prevUser,
        [field]: value
      };
      
      localStorage.setItem('chatUser', JSON.stringify(newUser));
      
      return newUser;
    });
  };

  // Function to update user avatar with cache busting
  const updateUserAvatar = (avatarUrl) => {
    setUser(prevUser => {
      if (!prevUser) return prevUser;
      
      const newUser = {
        ...prevUser,
        avatar: avatarUrl
      };
      
      localStorage.setItem('chatUser', JSON.stringify(newUser));
      
      return newUser;
    });
  };

  // Function to update user status
  const updateUserStatus = (status, isOnline) => {
    setUser(prevUser => {
      if (!prevUser) return prevUser;
      
      const newUser = {
        ...prevUser,
        status: status || prevUser.status,
        isOnline: isOnline !== undefined ? isOnline : prevUser.isOnline
      };
      
      localStorage.setItem('chatUser', JSON.stringify(newUser));
      
      return newUser;
    });
  };

  // Function to check if user is authenticated
  const isAuthenticated = () => {
    return !!user && !!localStorage.getItem('chatToken');
  };

  // Function to get current user with fresh data (optional)
  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('chatToken');
      if (!token) return;

      const response = await fetch('http://localhost:5000/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          updateUser(data.data);
        }
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  };

  const value = {
    user,
    login,
    logout,
    updateUser,           // Full user update
    updateUserField,      // Update specific field
    updateUserAvatar,     // Update avatar only
    updateUserStatus,     // Update status only
    isAuthenticated,      // Check authentication
    refreshUser,          // Refresh user data from server
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};