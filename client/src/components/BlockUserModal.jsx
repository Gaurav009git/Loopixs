import React, { useState } from 'react';
import './BlockUserModal.css';

const BlockUserModal = ({ isOpen, onClose, onBlock, user, isBlocked, onUnblock }) => {
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBlocked) {
      await handleUnblock();
    } else {
      await handleBlock();
    }
  };

  const handleBlock = async () => {
    setIsLoading(true);
    try {
      await onBlock(user._id || user.id, reason);
      setReason('');
      onClose();
    } catch (error) {
      console.error('Error blocking user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnblock = async () => {
    setIsLoading(true);
    try {
      await onUnblock(user._id || user.id);
      onClose();
    } catch (error) {
      console.error('Error unblocking user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {isBlocked ? 'Unblock User' : 'Block User'}
          </h3>
          <button className="close-btn" onClick={handleClose}>×</button>
        </div>

        <div className="modal-body">
          <div className="user-info">
            <img 
              src={user.avatar || '/default-avatar.png'} 
              alt={user.username}
              className="user-avatar"
            />
            <div className="user-details">
              <span className="username">{user.username}</span>
              <span className="email">{user.email}</span>
            </div>
          </div>

          {!isBlocked ? (
            <>
              <p className="warning-text">
                🔒 Blocking will prevent you from sending and receiving messages from this user.
              </p>
              
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="reason">Reason (optional):</label>
                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why are you blocking this user?"
                    rows="3"
                    className="reason-input"
                  />
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="btn btn-secondary"
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-danger"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Blocking...' : 'Block User'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <p className="info-text">
                This user is currently blocked. Unblock to resume messaging.
              </p>
              
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-secondary"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUnblock}
                  className="btn btn-success"
                  disabled={isLoading}
                >
                  {isLoading ? 'Unblocking...' : 'Unblock User'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlockUserModal;