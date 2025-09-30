window.onload = function() {
  const jitsiContainer = document.getElementById('jitsi-container');
  const urlParams = new URLSearchParams(window.location.search);
  const roomParam = urlParams.get('room');

  if (!roomParam) {
    jitsiContainer.innerHTML = `
      <div class="video-error">
        Error: No room specified.<br>Please return to the dashboard and try again.
      </div>`;
    return;
  }

  const roomName = "vitalguard-sih-" + roomParam;
  const domain = "meet.jit.si";

  const options = {
    roomName: roomName,
    parentNode: jitsiContainer,
    width: '100%',
    height: '100%',
    userInfo: {
      displayName: 'Vital Guard User',
    },
    configOverwrite: {
      startWithAudioMuted: false,
      startWithVideoMuted: false,
      enableWelcomePage: false,
    },
    interfaceConfigOverwrite: {
      SHOW_JITSI_WATERMARK: false,
      SHOW_WATERMARK_FOR_GUESTS: false,
      SHOW_BRAND_WATERMARK: false,
      SHOW_DEEP_LINKING_IMAGE: false,
      DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
      SHOW_CHROME_EXTENSION_BANNER: false,
    },
  };

  try {
    const api = new JitsiMeetExternalAPI(domain, options);
  } catch (error) {
    jitsiContainer.innerHTML = `
      <div class="video-error">
        Error loading video call.<br>
        Please use the latest version of Chrome or Chromium.<br>${error.message}
      </div>`;
  }
};
