const recorder = createRecorder();
let promptIndex = 0;
const recordings = [];

const welcomeScreen = document.getElementById("welcome-screen");
const cameraScreen = document.getElementById("camera-screen");
const promptScreen = document.getElementById("prompt-screen");
const recordingScreen = document.getElementById("recording-screen");
const completeScreen = document.getElementById("complete-screen");
const cameraPreview = document.getElementById("camera-preview");
const recPreview = document.getElementById("rec-preview");
const promptTitle = document.getElementById("prompt-title");
const promptHint = document.getElementById("prompt-hint");
const promptNumber = document.getElementById("prompt-number");
const promptTimer = document.getElementById("prompt-timer");
const recTimerDisplay = document.getElementById("rec-timer-display");
const recTimerBar = document.getElementById("rec-timer-bar");
const recPromptTitle = document.getElementById("rec-prompt-title");
const recordingsList = document.getElementById("recordings-list");

recorder.setCallbacks({
  _onReady: onRecordingStarted,
  _onTick: onTick,
  _onStop: onRecordingStopped
});

document.getElementById("start-btn").addEventListener("click", async () => {
  const name = document.getElementById("candidate-name").value.trim();
  if (!name) return alert("Please enter your name.");
  try {
    const stream = await recorder.requestCamera();
    cameraPreview.srcObject = stream;
    showScreen(cameraScreen);
  } catch (err) {
    alert("Camera access is required. Please allow camera and microphone permissions.");
  }
});

document.getElementById("begin-btn").addEventListener("click", () => {
  showScreen(promptScreen);
  showNextPrompt();
});

let totalDuration = 0;
let currentDuration = 0;

function showScreen(screen) {
  [welcomeScreen, cameraScreen, promptScreen, recordingScreen, completeScreen].forEach(
    (s) => s.classList.add("hidden")
  );
  screen.classList.remove("hidden");
}

function showNextPrompt() {
  if (promptIndex >= PROMPTS.length) {
    recorder.releaseCamera();
    showComplete();
    return;
  }

  const prompt = PROMPTS[promptIndex];
  promptNumber.textContent = `Question ${prompt.id} of ${PROMPTS.length}`;
  promptTitle.textContent = prompt.text;
  promptTimer.textContent = formatTime(prompt.duration);
  currentDuration = prompt.duration;
  totalDuration = prompt.duration;
  recPromptTitle.textContent = prompt.text;
  recTimerDisplay.textContent = formatTime(prompt.duration);

  const bar = recTimerBar.querySelector("div");
  bar.style.width = "100%";
  bar.style.backgroundColor = "#22c55e";

  showScreen(promptScreen);

  let countdown = 3;
  promptHint.textContent = `Recording starts in ${countdown}...`;

  const prepInterval = setInterval(() => {
    countdown--;
    if (countdown <= 0) {
      clearInterval(prepInterval);
      promptHint.textContent = `💡 ${prompt.hint}`;
      beginRecording();
    } else {
      promptHint.textContent = `Recording starts in ${countdown}...`;
    }
  }, 1000);
}

function beginRecording() {
  recPreview.srcObject = recorder.getVideoStream();
  showScreen(recordingScreen);
  recorder.startRecording(currentDuration);
}

function onRecordingStarted() {
  updateTimer(totalDuration);
}

function onTick(remaining) {
  updateTimer(remaining);
}

function updateTimer(remaining) {
  recTimerDisplay.textContent = formatTime(Math.max(0, remaining));
  const pct = (remaining / totalDuration) * 100;
  const bar = recTimerBar.querySelector("div");
  bar.style.width = pct + "%";

  if (remaining <= 10) {
    bar.style.backgroundColor = "#ef4444";
  } else if (remaining <= 20) {
    bar.style.backgroundColor = "#f59e0b";
  }
}

function onRecordingStopped(result) {
  recordings.push({
    prompt: PROMPTS[promptIndex],
    blob: result.blob,
    url: result.url
  });

  promptIndex++;
  setTimeout(() => showNextPrompt(), 800);
}

function showComplete() {
  showScreen(completeScreen);
  recordingsList.innerHTML = "";

  recordings.forEach((rec, i) => {
    const card = document.createElement("div");
    card.className = "recording-card";

    const info = document.createElement("div");
    info.className = "recording-info";

    const qNum = document.createElement("span");
    qNum.className = "recording-qnum";
    qNum.textContent = `Q${rec.prompt.id}`;

    const qText = document.createElement("span");
    qText.className = "recording-qtext";
    qText.textContent = rec.prompt.text;

    const video = document.createElement("video");
    video.src = rec.url;
    video.controls = true;
    video.playsInline = true;
    video.className = "recording-video";

    const dlBtn = document.createElement("button");
    dlBtn.className = "download-btn";
    dlBtn.textContent = "Download";
    dlBtn.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = rec.url;
      a.download = `interview-q${rec.prompt.id}-${new Date().toISOString().slice(0, 10)}.webm`;
      a.click();
    });

    info.appendChild(qNum);
    info.appendChild(qText);
    card.appendChild(info);
    card.appendChild(video);
    card.appendChild(dlBtn);
    recordingsList.appendChild(card);
  });

  const downloadAll = document.createElement("button");
  downloadAll.className = "btn btn-primary";
  downloadAll.textContent = "Download All Recordings";
  downloadAll.style.width = "100%";
  downloadAll.style.marginTop = "24px";
  downloadAll.addEventListener("click", () => {
    recordings.forEach((rec, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = rec.url;
        a.download = `interview-q${rec.prompt.id}-${new Date().toISOString().slice(0, 10)}.webm`;
        a.click();
      }, i * 500);
    });
  });
  recordingsList.appendChild(downloadAll);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
