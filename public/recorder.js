function createRecorder() {
  let mediaRecorder = null;
  let stream = null;
  let chunks = [];
  let onReady = null;
  let onTick = null;
  let onStop = null;
  let timerInterval = null;
  let secondsRemaining = 0;

  async function requestCamera() {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: "user" },
      audio: true
    });
    return stream;
  }

  function getVideoStream() {
    return stream;
  }

  function startRecording(durationSeconds) {
    chunks = [];
    secondsRemaining = durationSeconds;

    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";

    mediaRecorder = new MediaRecorder(stream, { mimeType });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstart = () => {
      if (onReady) onReady();
      timerInterval = setInterval(() => {
        secondsRemaining--;
        if (onTick) onTick(secondsRemaining);
        if (secondsRemaining <= 0) {
          stopRecording();
        }
      }, 1000);
    };

    mediaRecorder.onstop = () => {
      clearInterval(timerInterval);
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      if (onStop) onStop({ blob, url, duration: durationSeconds });
    };

    mediaRecorder.start(1000);
  }

  function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
  }

  function releaseCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  }

  function setCallbacks({ _onReady, _onTick, _onStop }) {
    onReady = _onReady;
    onTick = _onTick;
    onStop = _onStop;
  }

  return {
    requestCamera,
    getVideoStream,
    startRecording,
    stopRecording,
    releaseCamera,
    setCallbacks
  };
}
