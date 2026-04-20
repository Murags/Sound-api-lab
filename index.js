const audio = document.querySelector("#audio-player");
const pageShell = document.querySelector(".page-shell");
const playButton = document.querySelector("#play-btn");
const pauseButton = document.querySelector("#pause-btn");
const loopButton = document.querySelector("#loop-btn");
const volumeSlider = document.querySelector("#volume-slider");
const volumeValue = document.querySelector("#volume-value");
const playerState = document.querySelector("#player-state");
const loopState = document.querySelector("#loop-state");

const AudioContextClass = window.AudioContext || window.webkitAudioContext;

let audioContext;
let sourceNode;
let gainNode;
let usingWebAudio = false;

function updateVolumeUI(value) {
    volumeValue.textContent = `${value}%`;
}

function updatePlaybackUI(message, isPlaying = false) {
    pageShell.classList.toggle("is-playing", isPlaying);
    playerState.textContent = message;
}

function updateLoopUI(isLooping) {
    loopButton.classList.toggle("is-active", isLooping);
    loopState.classList.toggle("is-active", isLooping);
    loopState.textContent = isLooping ? "Loop On" : "Loop Off";
}

function initializeUI() {
    updateVolumeUI(volumeSlider.value);
    updatePlaybackUI("Ready");
    updateLoopUI(false);
}

function applyVolume(value) {
    if (usingWebAudio && gainNode && audioContext) {
        gainNode.gain.setValueAtTime(value / 100, audioContext.currentTime);
        audio.volume = 1;
        return;
    }

    audio.volume = value / 100;
}

function ensureAudioGraph() {
    if (!AudioContextClass) {
        usingWebAudio = false;
        updatePlaybackUI("Web Audio Unsupported");
        return false;
    }

    if (audioContext) {
        return true;
    }

    try {
        audioContext = new AudioContextClass();
        sourceNode = audioContext.createMediaElementSource(audio);
        gainNode = audioContext.createGain();

        sourceNode.connect(gainNode);
        gainNode.connect(audioContext.destination);

        usingWebAudio = true;
        applyVolume(Number(volumeSlider.value));
        return true;
    } catch (error) {
        usingWebAudio = false;
        console.error("Web Audio setup failed:", error);
        updatePlaybackUI("Audio Fallback");
        applyVolume(Number(volumeSlider.value));
        return false;
    }
}

async function playAudio() {
    ensureAudioGraph();

    if (audioContext && audioContext.state === "suspended") {
        await audioContext.resume();
    }

    await audio.play();
}

function pauseAudio() {
    audio.pause();
}

function toggleLoop() {
    audio.loop = !audio.loop;
    return audio.loop;
}

audio.preload = "auto";
audio.muted = false;
audio.load();

initializeUI();
applyVolume(Number(volumeSlider.value));

playButton.addEventListener("click", async () => {
    try {
        await playAudio();
    } catch (error) {
        console.error("Playback failed:", error);
        updatePlaybackUI("Playback Blocked");
    }
});

pauseButton.addEventListener("click", () => {
    pauseAudio();
});

volumeSlider.addEventListener("input", (event) => {
    const sliderValue = Number(event.target.value);
    updateVolumeUI(sliderValue);
    applyVolume(sliderValue);
});

loopButton.addEventListener("click", () => {
    const isLooping = toggleLoop();
    updateLoopUI(isLooping);
});

audio.addEventListener("play", () => {
    updatePlaybackUI("Playing", true);
});

audio.addEventListener("pause", () => {
    if (!audio.ended) {
        updatePlaybackUI("Paused");
    }
});

audio.addEventListener("ended", () => {
    updatePlaybackUI("Ended");
});

audio.addEventListener("canplay", () => {
    if (audio.paused && audio.currentTime === 0) {
        updatePlaybackUI("Ready");
    }
});

audio.addEventListener("error", () => {
    console.error("Audio file error:", audio.error);
    updatePlaybackUI("Audio Error");
});
