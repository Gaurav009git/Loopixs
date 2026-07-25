import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import ResetPassword from './ResetPassword'; // Add this import
import './Auth.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState('request'); // 'request', 'sent', 'reset'

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await authAPI.forgotPassword(email);
      
      if (response.data.success) {
        setMessage(response.data.message);
        setStep('sent');
        
        // Demo: Show the reset token (in production, this would be sent via email)
        if (response.data.resetToken) {
          console.log('Reset Token:', response.data.resetToken);
          setMessage(prev => prev + ` Demo Token: ${response.data.resetToken}`);
        }
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  const handleResetClick = () => {
    setStep('reset');
  };

  if (step === 'sent') {
    return (
      <div className="auth-container">
        <div className="auth-glass">
          <div className="auth-card">
            <div className="auth-header">
              <div className="logo">
                <span className="logo-icon">∞</span>
                <h1>Loopixs</h1>
              </div>
              <h2>Check Your Email</h2>
              <p>We've sent password reset instructions</p>
            </div>

            <div className="success-message-large">
              <div className="success-icon">📧</div>
              <h3>Email Sent!</h3>
              <p>If an account exists for {email}, you will receive password reset instructions.</p>
              <p className="demo-note">
                <strong>Demo:</strong> Check console for reset token
              </p>
            </div>

            <div className="auth-actions">
              <button 
                onClick={handleResetClick}
                className="auth-btn secondary"
              >
                Enter Reset Token
              </button>
              <Link to="/login" className="auth-link">
                Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'reset') {
    return <ResetPassword email={email} />;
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
            <h2>Reset Your Password</h2>
            <p>Enter your email to receive reset instructions</p>
          </div>

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <div className="input-icon">📧</div>
              <input
                type="email"
                name="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" disabled={loading} className="auth-btn">
              {loading ? (
                <div className="spinner"></div>
              ) : (
                'Send Reset Instructions'
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Remember your password? <Link to="/login" className="auth-link">Back to Login</Link></p>
          </div>

          <div className="demo-credentials">
            <p><strong>💡 Demo Feature</strong></p>
            <p>Reset token will be logged to console for testing</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;