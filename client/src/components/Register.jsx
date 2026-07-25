import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Clear specific error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (formData.username.length < 4) {
      newErrors.username = 'Username must be at least 4 characters long';
    }

    if (!formData.username.match(/^[a-zA-Z0-9_]+$/)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
    if (!passwordRegex.test(formData.password)) {
      newErrors.password = 'Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number';
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getPasswordStrength = (password) => {
    if (password.length === 0) return { strength: 0, text: '' };
    if (password.length < 9) return { strength: 1, text: 'Too short' };
    
    let strength = 1;
    let requirements = [];
    
    if (/[a-z]/.test(password)) strength++;
    else requirements.push('lowercase letter');
    
    if (/[A-Z]/.test(password)) strength++;
    else requirements.push('uppercase letter');
    
    if (/\d/.test(password)) strength++;
    else requirements.push('number');
    
    const strengthText = requirements.length > 0 
      ? `Missing: ${requirements.join(', ')}`
      : 'Strong password!';
    
    return { strength, text: strengthText };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);

    try {
      const { confirmPassword, ...userData } = formData;
      const response = await authAPI.register(userData);
      
      if (response.data.success) {
        login(response.data.user, response.data.token);
        navigate('/chat');
      }
    } catch (error) {
      setErrors({ 
        submit: error.response?.data?.message || 'Registration failed' 
      });
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.password);

  return (
    <div className="auth-container">
      <div className="auth-glass">
        <div className="auth-card">
          <div className="auth-header">
            <div className="logo">
              <span className="logo-icon">∞</span>
              <h1>Loopixs</h1>
            </div>
            <h2>Join Loopixs</h2>
            <p>Sign up to start chatting with friends</p>
          </div>

          {errors.submit && <div className="error-message">{errors.submit}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                placeholder="Choose a username (min. 4 characters)"
                value={formData.username}
                onChange={handleChange}
                required
                minLength="4"
                maxLength="20"
                pattern="[a-zA-Z0-9_]+"
                title="Username can only contain letters, numbers, and underscores"
              />
              {errors.username && <span className="error-text">{errors.username}</span>}
              {formData.username && !errors.username && formData.username.length >= 4 && (
                <span className="success-text">✓ Username available</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength="9"
              />
              {errors.password && <span className="error-text">{errors.password}</span>}
              
              {/* Password Strength Indicator */}
              {formData.password && (
                <div className="password-strength">
                  <div className="strength-bar">
                    <div 
                      className={`strength-fill strength-${passwordStrength.strength}`}
                    ></div>
                  </div>
                  <span className={`strength-text strength-${passwordStrength.strength}`}>
                    {passwordStrength.text}
                  </span>
                </div>
              )}

              {/* Password Requirements */}
              <div className="password-requirements">
                <p>Password must contain:</p>
                <ul>
                  <li className={formData.password.length >= 9 ? 'met' : ''}>
                    ✓ At least 9 characters
                  </li>
                  <li className={/[a-z]/.test(formData.password) ? 'met' : ''}>
                    ✓ One lowercase letter
                  </li>
                  <li className={/[A-Z]/.test(formData.password) ? 'met' : ''}>
                    ✓ One uppercase letter
                  </li>
                  <li className={/\d/.test(formData.password) ? 'met' : ''}>
                    ✓ One number
                  </li>
                </ul>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
              {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
              {formData.confirmPassword && formData.password === formData.confirmPassword && !errors.confirmPassword && (
                <span className="success-text">✓ Passwords match</span>
              )}
            </div>

            <button type="submit" disabled={loading} className="auth-btn">
              {loading ? (
                <div className="spinner"></div>
              ) : (
                'Sign Up'
              )}
            </button>
          </form>

          <div className="auth-divider">
            <span>OR</span>
          </div>

          <div className="auth-footer">
            <p>Already have an account? <Link to="/login" className="auth-link">Log in</Link></p>
          </div>

          <div className="demo-credentials">
            <p><strong>🔒 Strong password required</strong></p>
            <p>9+ characters with uppercase, lowercase, and number</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;