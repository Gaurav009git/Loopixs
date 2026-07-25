import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom'; // Added Link import
import { authAPI } from '../services/api';
import './Auth.css';

const ResetPassword = ({ email: propEmail }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    token: searchParams.get('token') || '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(!!searchParams.get('token'));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(propEmail || '');

  // Verify token on component mount if token is provided
  React.useEffect(() => {
    const verifyToken = async () => {
      if (formData.token) {
        setVerifying(true);
        try {
          const response = await authAPI.verifyResetToken(formData.token);
          if (response.data.success) {
            setEmail(response.data.email);
            setMessage('Reset token is valid. You can now set your new password.');
          }
        } catch (error) {
          setError('Invalid or expired reset token');
        } finally {
          setVerifying(false);
        }
      }
    };

    verifyToken();
  }, [formData.token]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const validateForm = () => {
    if (!formData.token) {
      setError('Reset token is required');
      return false;
    }

    if (!formData.newPassword || !formData.confirmPassword) {
      setError('All fields are required');
      return false;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,}$/;
    if (!passwordRegex.test(formData.newPassword)) {
      setError('Password must be at least 9 characters long, contain at least one uppercase letter, one lowercase letter, and one number');
      return false;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    return true;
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
    setError('');

    try {
      const response = await authAPI.resetPassword({
        token: formData.token,
        newPassword: formData.newPassword
      });
      
      if (response.data.success) {
        setMessage('Password has been reset successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);

  if (verifying) {
    return (
      <div className="auth-container">
        <div className="auth-glass">
          <div className="auth-card">
            <div className="loading-message">
              <div className="spinner large"></div>
              <p>Verifying reset token...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-glass">
        <div className="auth-card">
          <div className="auth-header">
            <div className="logo">
              <span className="logo-icon">∞</span>
              <h1>Loopixs</h1>
            </div>
            <h2>Set New Password</h2>
            <p>Create a new strong password for your account</p>
            {email && <p className="user-email">Account: {email}</p>}
          </div>

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="token">Reset Token</label>
              <input
                type="text"
                id="token"
                name="token"
                placeholder="Paste your reset token here"
                value={formData.token}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                placeholder="Enter new password"
                value={formData.newPassword}
                onChange={handleChange}
                required
                minLength="9"
              />
              
              {/* Password Strength Indicator */}
              {formData.newPassword && (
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
                  <li className={formData.newPassword.length >= 9 ? 'met' : ''}>
                    ✓ At least 9 characters
                  </li>
                  <li className={/[a-z]/.test(formData.newPassword) ? 'met' : ''}>
                    ✓ One lowercase letter
                  </li>
                  <li className={/[A-Z]/.test(formData.newPassword) ? 'met' : ''}>
                    ✓ One uppercase letter
                  </li>
                  <li className={/\d/.test(formData.newPassword) ? 'met' : ''}>
                    ✓ One number
                  </li>
                </ul>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Confirm your new password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
              {formData.confirmPassword && formData.newPassword === formData.confirmPassword && (
                <span className="success-text">✓ Passwords match</span>
              )}
            </div>

            <button type="submit" disabled={loading} className="auth-btn">
              {loading ? (
                <div className="spinner"></div>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Remember your password? <Link to="/login" className="auth-link">Back to Login</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;