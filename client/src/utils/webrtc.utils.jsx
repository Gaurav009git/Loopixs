// WebRTC configuration and utilities
export const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    // Add TURN servers here later for production
    // {
    //   urls: 'turn:your-turn-server.com:3478',
    //   username: 'username',
    //   credential: 'password'
    // }
  ]
};

// Create a new RTCPeerConnection
export const createPeerConnection = () => {
  try {
    return new RTCPeerConnection(ICE_SERVERS);
  } catch (error) {
    console.error('Failed to create peer connection:', error);
    throw error;
  }
};

// Get user media (audio/video)
export const getUserMedia = async (constraints = { audio: true, video: true }) => {
  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    console.error('Error accessing media devices:', error);
    throw error;
  }
};

// Create an offer for the call
export const createOffer = async (peerConnection) => {
  try {
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    return offer;
  } catch (error) {
    console.error('Error creating offer:', error);
    throw error;
  }
};

// Create an answer for the call
export const createAnswer = async (peerConnection) => {
  try {
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    return answer;
  } catch (error) {
    console.error('Error creating answer:', error);
    throw error;
  }
};

// Add local stream to peer connection
export const addLocalStreamToConnection = (peerConnection, localStream) => {
  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });
};

// Clean up media tracks
export const cleanupMediaTracks = (stream) => {
  if (stream) {
    stream.getTracks().forEach(track => {
      track.stop();
    });
  }
};