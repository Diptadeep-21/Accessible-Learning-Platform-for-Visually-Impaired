// src/utils/voiceUtils.js
// Stable Voice Control System for Accessible Learning Platform

let recognition = null;
let isListening = false;
let onResultCallback = null;
let spacebarPressed = false;

let keyDownHandler = null;
let keyUpHandler = null;

// ---------------- SPEECH RECOGNITION ----------------
if ("SpeechRecognition" in window || "webkitSpeechRecognition" in window) {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
  if (event.results.length > 0) {
    window.dispatchEvent(new Event("voiceProcessing"));
    const transcript = event.results[0][0].transcript.trim();
    console.log("Voice command:", transcript);

    // One RAF tick ensures child components' useEffect listeners
    // are fully attached before the command fires
    requestAnimationFrame(() => {
      if (onResultCallback) onResultCallback(transcript);
    });
  }
};

  recognition.onerror = () => {
    isListening = false;

    // ✅ NEW: stop animation if error
    window.dispatchEvent(new Event("voiceEnd"));
  };

  recognition.onend = () => {
    isListening = false;

    // ✅ NEW: stop animation when recognition ends
    window.dispatchEvent(new Event("voiceEnd"));
  };

} else {
  console.error("Speech Recognition not supported");
}

// ---------------- TEXT TO SPEECH ----------------

// Queue to hold utterances before voices are ready
let speechQueue = [];
let voicesReady = false;

const _doSpeak = (text, onEnd) => {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  const savedRate = parseFloat(localStorage.getItem("alp_speechRate"));
  const savedPitch = parseFloat(localStorage.getItem("alp_speechPitch"));
  utterance.rate = Number.isFinite(savedRate) ? savedRate : 0.9;
  utterance.pitch = Number.isFinite(savedPitch) ? savedPitch : 1;
  utterance.volume = 1;
  utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
};

export const applyAccessibilityPrefs = (prefs) => {
  if (!prefs) return;
  if (prefs.speechRate !== undefined) {
    localStorage.setItem("alp_speechRate", String(prefs.speechRate));
  }
  if (prefs.speechPitch !== undefined) {
    localStorage.setItem("alp_speechPitch", String(prefs.speechPitch));
  }
  if (prefs.highContrast !== undefined) {
    localStorage.setItem("alp_highContrast", String(Boolean(prefs.highContrast)));
    document.documentElement.classList.toggle("alp-high-contrast", Boolean(prefs.highContrast));
  }
  if (prefs.fontScale !== undefined) {
    localStorage.setItem("alp_fontScale", String(prefs.fontScale));
    document.documentElement.style.fontSize = `${Math.round(Number(prefs.fontScale) * 16)}px`;
  }
};

const flushQueue = () => {
  // Drain queued utterances in order, only the last onEnd matters
  while (speechQueue.length > 0) {
    const { text, onEnd } = speechQueue.shift();
    _doSpeak(text, speechQueue.length === 0 ? onEnd : () => {});
  }
};

export const speak = (text, onEnd = () => {}) => {

  const doSpeak = () => {

    if (voicesReady) {
      _doSpeak(text, onEnd);
      return;
    }

    const voices = window.speechSynthesis.getVoices();

    if (voices.length > 0) {
      voicesReady = true;
      _doSpeak(text, onEnd);
      return;
    }

    speechQueue.push({ text, onEnd });

    window.speechSynthesis.onvoiceschanged = () => {
      voicesReady = true;
      window.speechSynthesis.onvoiceschanged = null;
      flushQueue();
    };
  };

  if (isListening) {

    const handler = () => {
      window.removeEventListener("voiceEnd", handler);
      doSpeak();
    };

    window.addEventListener("voiceEnd", handler, { once: true });
    return;
  }

  doSpeak();
};

// ---------------- LISTENING CONTROL ----------------
const startListening = (callback) => {
  if (!recognition || isListening || !spacebarPressed) return;

  onResultCallback = callback;

  try {
    recognition.start();
    isListening = true;

    // ✅ NEW: trigger listening animation
    window.dispatchEvent(new Event("voiceStart"));

  } catch (e) {
    console.warn("Recognition start failed");
  }
};

const stopListening = () => {
  if (recognition && isListening) {
    try {
      recognition.stop();
    } catch (e) {}

    isListening = false;

    // ✅ NEW: trigger stop animation
    window.dispatchEvent(new Event("voiceEnd"));
  }
};

// ---------------- REMOVE LISTENERS ----------------
export const removeSpacebarListening = () => {
  if (keyDownHandler) window.removeEventListener("keydown", keyDownHandler);
  if (keyUpHandler) window.removeEventListener("keyup", keyUpHandler);

  keyDownHandler = null;
  keyUpHandler = null;
  spacebarPressed = false;

  stopListening();

  console.log("Voice control removed");
};

// ---------------- GLOBAL SPACEBAR HANDLER ----------------
const playMicCue = (freq = 660, duration = 0.09) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
    osc.onended = () => ctx.close();
  } catch (e) {}
};

export const setupSpacebarListening = (onVoiceCommand) => {
  // Remove existing listeners first
  removeSpacebarListening();

  keyDownHandler = (e) => {
    const activeElement = document.activeElement;

    // 🚫 Allow space in input fields
    if (
      activeElement &&
      (
        activeElement.tagName === "INPUT" ||
        activeElement.tagName === "TEXTAREA" ||
        activeElement.isContentEditable
      )
    ) {
      return;
    }

    if (e.code === "Space") {
      e.preventDefault();

      if (!spacebarPressed) {
        spacebarPressed = true;
        window.speechSynthesis.cancel();
        playMicCue(660, 0.09);
        startListening(onVoiceCommand);
      }
    }
  };

  keyUpHandler = (e) => {
    const activeElement = document.activeElement;

    if (
      activeElement &&
      (
        activeElement.tagName === "INPUT" ||
        activeElement.tagName === "TEXTAREA" ||
        activeElement.isContentEditable
      )
    ) {
      return;
    }

    if (e.code === "Space") {
      e.preventDefault();

      spacebarPressed = false;

      stopListening();
    }
  };

  window.addEventListener("keydown", keyDownHandler);
  window.addEventListener("keyup", keyUpHandler);

  console.log("Voice control activated");
};