window.onload = () => {
    const jitsiContainer = document.getElementById('jitsi-container');
    const urlParams = new URLSearchParams(window.location.search);
    const roomName = urlParams.get('room');

    if (!roomName) {
        jitsiContainer.innerHTML = '<h1>Error: No consultation room specified.</h1>';
        return;
    }

    const domain = 'meet.jit.si';
    const options = {
        roomName: `vitalguard-sih-${roomName}`,
        width: '100%',
        height: '100%',
        parentNode: jitsiContainer,
        userInfo: {
            displayName: 'Vital Guard User'
        },
        configOverwrite: {
            startWithAudioMuted: true,
            startWithVideoMuted: true,
        },
        interfaceConfigOverwrite: {
            SHOW_CHROME_EXTENSION_BANNER: false,
        },
    };
    const api = new JitsiMeetExternalAPI(domain, options);
};