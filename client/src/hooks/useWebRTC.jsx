import { useState, useRef, useCallback, useEffect } from 'react';
import {
  createPeerConnection,
  getUserMedia,
  createOffer,
  createAnswer,
  addLocalStreamToConnection,
  cleanupMediaTracks
} from '../utils/webrtc.utils';

const useWebRTC = (socket, currentUserId) => {
  // Refs for WebRTC objects
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  
  // State for call management
  const [callState, setCallState] = useState({
    isInCall: false,
    isCalling: false,
    isRinging: false,
    isReceivingCall: false,
    callType: null, // 'video' or 'audio'
    caller: null,
    receiver: null,
    localMicEnabled: true,
    localCameraEnabled: true
  });

  // State for media streams
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  // Cleanup function
  const cleanupCall = useCallback(() => {
    console.log('Cleaning up call...');
    
    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    
    // Stop local media tracks
    cleanupMediaTracks(localStreamRef.current);
    localStreamRef.current = null;
    
    // Clear streams
    setLocalStream(null);
    setRemoteStream(null);
    remoteStreamRef.current = null;
    
    // Reset call state
    setCallState({
      isInCall: false,
      isCalling: false,
      isRinging: false,
      isReceivingCall: false,
      callType: null,
      caller: null,
      receiver: null,
      localMicEnabled: true,
      localCameraEnabled: true
    });
    
    // Notify server that call has ended
    if (socket) {
      socket.emit('call:end', {
        caller: callState.caller,
        receiver: callState.receiver
      });
    }
  }, [socket, callState.caller, callState.receiver]);

  // Initialize peer connection
  const initializePeerConnection = useCallback(() => {
    try {
      const pc = createPeerConnection();
      peerConnectionRef.current = pc;
      
      // Set up event listeners for peer connection
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('call:ice-candidate', {
            candidate: event.candidate,
            targetUserId: callState.receiver || callState.caller
          });
        }
      };
      
      pc.ontrack = (event) => {
        console.log('Received remote track');
        if (event.streams && event.streams[0]) {
          const stream = event.streams[0];
          remoteStreamRef.current = stream;
          setRemoteStream(new MediaStream(stream.getTracks()));
        }
      };
      
      pc.onconnectionstatechange = () => {
        console.log('Connection state:', pc.connectionState);
        if (pc.connectionState === 'disconnected' || 
            pc.connectionState === 'failed' || 
            pc.connectionState === 'closed') {
          cleanupCall();
        }
      };
      
      return pc;
    } catch (error) {
      console.error('Failed to initialize peer connection:', error);
      cleanupCall();
      return null;
    }
  }, [cleanupCall, socket, callState.receiver, callState.caller]);

  // Start a call (initiate)
  const startCall = useCallback(async (receiverId, callType = 'video') => {
    try {
      console.log(`Starting ${callType} call to ${receiverId}`);
      
      // Get local media stream
      const constraints = {
        audio: true,
        video: callType === 'video'
      };
      
      const stream = await getUserMedia(constraints);
      localStreamRef.current = stream;
      setLocalStream(stream);
      
      // Initialize peer connection
      const pc = initializePeerConnection();
      if (!pc) throw new Error('Failed to create peer connection');
      
      // Add local stream to peer connection
      addLocalStreamToConnection(pc, stream);
      
      // Create and send offer
      const offer = await createOffer(pc);
      
      // Update call state
      setCallState(prev => ({
        ...prev,
        isCalling: true,
        isRinging: true,
        callType,
        caller: currentUserId,
        receiver: receiverId
      }));
      
      // Send call request via socket
      if (socket) {
        socket.emit('call:request', {
          caller: currentUserId,
          receiver: receiverId,
          callType,
          offer
        });
      }
      
    } catch (error) {
      console.error('Error starting call:', error);
      cleanupCall();
      throw error;
    }
  }, [currentUserId, initializePeerConnection, socket, cleanupCall]);

  // Accept incoming call
  const acceptCall = useCallback(async () => {
    try {
      if (!callState.isReceivingCall || !peerConnectionRef.current) {
        throw new Error('No incoming call to accept');
      }
      
      // Get local media stream
      const constraints = {
        audio: true,
        video: callState.callType === 'video'
      };
      
      const stream = await getUserMedia(constraints);
      localStreamRef.current = stream;
      setLocalStream(stream);
      
      // Add local stream to peer connection
      addLocalStreamToConnection(peerConnectionRef.current, stream);
      
      // Create and send answer
      const answer = await createAnswer(peerConnectionRef.current);
      
      // Update call state
      setCallState(prev => ({
        ...prev,
        isInCall: true,
        isReceivingCall: false,
        isRinging: false,
        localMicEnabled: true,
        localCameraEnabled: callState.callType === 'video'
      }));
      
      // Send answer via socket
      if (socket) {
        socket.emit('call:accept', {
          caller: callState.caller,
          receiver: currentUserId,
          answer
        });
      }
      
    } catch (error) {
      console.error('Error accepting call:', error);
      cleanupCall();
      throw error;
    }
  }, [callState, currentUserId, socket, cleanupCall]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    console.log('Rejecting call');
    
    if (socket && callState.caller) {
      socket.emit('call:reject', {
        caller: callState.caller,
        receiver: currentUserId
      });
    }
    
    cleanupCall();
  }, [socket, callState.caller, currentUserId, cleanupCall]);

  // End current call
  const endCall = useCallback(() => {
    console.log('Ending call');
    cleanupCall();
  }, [cleanupCall]);

  // Toggle local microphone
  const toggleMic = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      
      setCallState(prev => ({
        ...prev,
        localMicEnabled: !prev.localMicEnabled
      }));
    }
  }, []);

  // Toggle local camera
  const toggleCamera = useCallback(() => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      
      setCallState(prev => ({
        ...prev,
        localCameraEnabled: !prev.localCameraEnabled
      }));
    }
  }, []);

  // Handle incoming call request
  const handleIncomingCall = useCallback((data) => {
    console.log('Incoming call request:', data);
    
    // Initialize peer connection for incoming call
    const pc = initializePeerConnection();
    if (!pc) return;
    
    // Set remote description (offer)
    pc.setRemoteDescription(new RTCSessionDescription(data.offer))
      .then(() => {
        setCallState({
          isInCall: false,
          isCalling: false,
          isRinging: false,
          isReceivingCall: true,
          callType: data.callType,
          caller: data.caller,
          receiver: currentUserId,
          localMicEnabled: true,
          localCameraEnabled: data.callType === 'video'
        });
      })
      .catch(error => {
        console.error('Error setting remote description:', error);
        cleanupCall();
      });
  }, [initializePeerConnection, currentUserId, cleanupCall]);

  // Handle call accepted
  const handleCallAccepted = useCallback(async (data) => {
    try {
      console.log('Call accepted:', data);
      
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );
        
        setCallState(prev => ({
          ...prev,
          isInCall: true,
          isCalling: false,
          isRinging: false
        }));
      }
    } catch (error) {
      console.error('Error handling call acceptance:', error);
      cleanupCall();
    }
  }, [cleanupCall]);

  // Handle ICE candidate
  const handleIceCandidate = useCallback((data) => {
    if (peerConnectionRef.current && data.candidate) {
      peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate))
        .catch(error => {
          console.error('Error adding ICE candidate:', error);
        });
    }
  }, []);

  // Set up socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleCallRequest = (data) => handleIncomingCall(data);
    const handleCallAccept = (data) => handleCallAccepted(data);
    const handleCallReject = () => cleanupCall();
    const handleCallEnd = () => cleanupCall();
    const handleIceCandidate = (data) => handleIceCandidate(data);

    socket.on('call:request', handleCallRequest);
    socket.on('call:accept', handleCallAccept);
    socket.on('call:reject', handleCallReject);
    socket.on('call:end', handleCallEnd);
    socket.on('call:ice-candidate', handleIceCandidate);

    return () => {
      socket.off('call:request', handleCallRequest);
      socket.off('call:accept', handleCallAccept);
      socket.off('call:reject', handleCallReject);
      socket.off('call:end', handleCallEnd);
      socket.off('call:ice-candidate', handleIceCandidate);
    };
  }, [socket, handleIncomingCall, handleCallAccepted, handleIceCandidate, cleanupCall]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupCall();
    };
  }, [cleanupCall]);

  return {
    // State
    callState,
    localStream,
    remoteStream,
    
    // Actions
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMic,
    toggleCamera,
    
    // Utility
    cleanupCall
  };
};

export default useWebRTC;