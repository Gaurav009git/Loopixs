import React from 'react';
import './CallInterface.css';

const CallInterface = ({
  callState,
  localStream,
  remoteStream,
  onEndCall,
  onToggleMic,
  onToggleCamera,
  onAcceptCall,
  onRejectCall
}) => {
  // Refs for video elements
  const localVideoRef = React.useRef(null);
  const remoteVideoRef = React.useRef(null);

  // Set video streams when they change
  React.useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  React.useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Incoming call UI
  if (callState.isReceivingCall) {
    return (
      <div className="incoming-call-overlay">
        <div className="incoming-call-modal">
          <div className="call-header">
            <h3>Incoming {callState.callType} Call</h3>
            <p>From: User {callState.caller}</p>
          </div>
          
          <div className="call-actions">
            <button 
              className="accept-btn"
              onClick={onAcceptCall}
            >
              <span role="img" aria-label="Accept">📞</span> Accept
            </button>
            
            <button 
              className="reject-btn"
              onClick={onRejectCall}
            >
              <span role="img" aria-label="Reject">❌</span> Reject
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active call UI
  if (callState.isInCall || callState.isCalling) {
    return (
      <div className="call-overlay">
        <div className="call-container">
          {/* Remote Video */}
          <div className="remote-video-container">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="remote-video"
              />
            ) : (
              <div className="remote-video-placeholder">
                <div className="user-avatar">
                  <span>User {callState.receiver || callState.caller}</span>
                </div>
                <p>{callState.isCalling ? 'Ringing...' : 'Connecting...'}</p>
              </div>
            )}
          </div>

          {/* Local Video */}
          <div className="local-video-container">
            {localStream && callState.callType === 'video' ? (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="local-video"
              />
            ) : callState.callType === 'video' ? (
              <div className="local-video-placeholder">
                <span>You</span>
              </div>
            ) : null}
          </div>

          {/* Call Controls */}
          <div className="call-controls">
            {callState.isInCall && (
              <>
                <button
                  className={`control-btn ${callState.localMicEnabled ? 'active' : 'muted'}`}
                  onClick={onToggleMic}
                  title={callState.localMicEnabled ? 'Mute' : 'Unmute'}
                >
                  <span role="img" aria-label="Microphone">
                    {callState.localMicEnabled ? '🎤' : '🔇'}
                  </span>
                </button>

                {callState.callType === 'video' && (
                  <button
                    className={`control-btn ${callState.localCameraEnabled ? 'active' : 'muted'}`}
                    onClick={onToggleCamera}
                    title={callState.localCameraEnabled ? 'Turn off camera' : 'Turn on camera'}
                  >
                    <span role="img" aria-label="Camera">
                      {callState.localCameraEnabled ? '📹' : '📷'}
                    </span>
                  </button>
                )}
              </>
            )}

            <button
              className="control-btn end-call"
              onClick={onEndCall}
              title="End Call"
            >
              <span role="img" aria-label="End call">📞</span>
            </button>
          </div>

          {/* Call Status */}
          <div className="call-status">
            <p>
              {callState.isCalling ? 'Calling...' : 'In Call'} | 
              {callState.callType === 'video' ? ' Video' : ' Audio'} | 
              Duration: 00:00 {/* Add timer logic if needed */}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default CallInterface;