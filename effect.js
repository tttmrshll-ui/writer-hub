document.addEventListener('DOMContentLoaded', () => {
  const focusText = document.getElementById('focusText');
  const timerDisplay = document.getElementById('timerDisplay');
  const wordCount = document.getElementById('wordCount');
  const charCount = document.getElementById('charCount');
  const sessionCount = document.getElementById('sessionCount');
  const startBtn = document.getElementById('startTimerBtn');
  const pauseBtn = document.getElementById('pauseTimerBtn');
  const resetBtn = document.getElementById('resetTimerBtn');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const playAmbientBtn = document.getElementById('playAmbientBtn');
  const musicStatus = document.getElementById('musicStatus');
  const trackSelect = document.getElementById('trackSelect');
  const formatToolbar = document.getElementById('formatToolbar');

  let timerSeconds = 0;
  let timerInterval = null;
  let sessionCountValue = 0;
  let audioCtx = null;
  let musicOn = false;

  const savedDraft = JSON.parse(localStorage.getItem('effectDraft') || '{}');
  if (savedDraft.html) {
    focusText.innerHTML = savedDraft.html;
  } else if (savedDraft.text) {
    focusText.innerText = savedDraft.text;
  }

  const savedTrack = localStorage.getItem('effectTrack');
  let currentTrackId = savedTrack || 'mist';

  function saveDraft() {
    localStorage.setItem('effectDraft', JSON.stringify({ html: focusText.innerHTML }));
  }

  function updateMetrics() {
    const text = focusText.innerText.trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    wordCount.textContent = words;
    charCount.textContent = focusText.innerText.length;
    saveDraft();
  }

  function formatTime(seconds) {
    const hrs = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  }

  function refreshTimer() {
    timerDisplay.textContent = formatTime(timerSeconds);
  }

  function startTimer() {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
      timerSeconds += 1;
      refreshTimer();
    }, 1000);
    sessionCountValue += 1;
    sessionCount.textContent = sessionCountValue;
  }

  function pauseTimer() {
    if (!timerInterval) return;
    clearInterval(timerInterval);
    timerInterval = null;
  }

  function resetTimer() {
    pauseTimer();
    timerSeconds = 0;
    refreshTimer();
  }

  function createAudioTrackOptions() {
    const tracks = [
      {
        id: 'mist',
        label: 'Туманная ночь',
        notes: [261.63, 293.66, 329.63, 349.23],
        waveform: 'sine',
        tempo: 950,
        filter: { frequency: 860, q: 1.0 }
      },
      {
        id: 'work',
        label: 'Lo-Fi фокус',
        notes: [220.00, 246.94, 293.66, 261.63],
        waveform: 'triangle',
        tempo: 780,
        filter: { frequency: 720, q: 1.1 }
      },
      {
        id: 'drive',
        label: 'Синтвейв драйв',
        notes: [196.00, 246.94, 293.66, 369.99],
        waveform: 'sawtooth',
        tempo: 650,
        filter: { frequency: 680, q: 1.4 }
      },
      {
        id: 'city',
        label: 'Городской вайб',
        notes: [261.63, 233.08, 196.00, 220.00],
        waveform: 'square',
        tempo: 720,
        filter: { frequency: 760, q: 1.3 }
      },
      {
        id: 'spark',
        label: 'Утренняя энергия',
        notes: [329.63, 392.00, 440.00, 493.88],
        waveform: 'triangle',
        tempo: 580,
        filter: { frequency: 980, q: 1.5 }
      },
      {
        id: 'nessa',
        label: 'Nessa Barrett — tired of california',
        notes: [220.00, 246.94, 261.63, 293.66, 329.63],
        waveform: 'sawtooth',
        tempo: 620,
        filter: { frequency: 840, q: 1.3 }
      },
      {
        id: 'rhythm',
        label: 'Ритм мыслей',
        notes: [220.00, 277.18, 311.13, 369.99],
        waveform: 'sine',
        tempo: 700,
        filter: { frequency: 640, q: 1.2 }
      }
    ];

    tracks.forEach((track) => {
      const option = document.createElement('option');
      option.value = track.id;
      option.textContent = track.label;
      trackSelect.appendChild(option);
    });

    trackSelect.value = currentTrackId;
    return tracks;
  }

  const audioTracks = createAudioTrackOptions();

  function getTrackSettings() {
    return audioTracks.find((track) => track.id === trackSelect.value) || audioTracks[0];
  }

  function createNotePlayer(frequency, duration, destination) {
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = getTrackSettings().filter.frequency;
    filter.Q.value = getTrackSettings().filter.q;

    osc.type = getTrackSettings().waveform;
    osc.frequency.value = frequency;
    gainNode.gain.setValueAtTime(0.0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.08);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration - 0.05);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function startAmbientMusic() {
    if (musicOn) return;
    const settings = getTrackSettings();
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.08;
    masterGain.connect(audioCtx.destination);

    let noteIndex = 0;
    function playNext() {
      if (!audioCtx) return;
      createNotePlayer(settings.notes[noteIndex], 0.8, masterGain);
      noteIndex = (noteIndex + 1) % settings.notes.length;
    }

    playNext();
    audioCtx.repeatTimer = setInterval(playNext, settings.tempo);

    musicOn = true;
    updateMusicLabel();
  }

  function stopAmbientMusic() {
    if (!musicOn || !audioCtx) return;
    clearInterval(audioCtx.repeatTimer);
    audioCtx.close();
    audioCtx = null;
    musicOn = false;
    updateMusicLabel();
  }

  function toggleMusic() {
    if (musicOn) stopAmbientMusic(); else startAmbientMusic();
  }

  function updateMusicLabel() {
    const label = getTrackSettings().label;
    musicStatus.textContent = musicOn ? `Мелодия «${label}» играет` : `Выбрано: ${label}`;
    playAmbientBtn.textContent = musicOn ? 'Остановить мелодию' : 'Включить мелодию';
    audioToggleBtn.textContent = musicOn ? 'Выключить музыку' : 'Музыка';
  }

  function applyFormat(command, value = null) {
    document.execCommand(command, false, value);
    focusText.focus();
  }

  function initToolbar() {
    formatToolbar.querySelectorAll('.format-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const command = button.dataset.command;
        const value = button.dataset.value || null;
        applyFormat(command, value);
      });
    });
  }

  focusText.addEventListener('input', updateMetrics);
  focusText.addEventListener('focus', () => focusText.classList.add('focus-active'));
  focusText.addEventListener('blur', () => focusText.classList.remove('focus-active'));

  startBtn.addEventListener('click', startTimer);
  pauseBtn.addEventListener('click', pauseTimer);
  resetBtn.addEventListener('click', resetTimer);
  audioToggleBtn.addEventListener('click', toggleMusic);
  playAmbientBtn.addEventListener('click', toggleMusic);
  trackSelect.addEventListener('change', () => {
    localStorage.setItem('effectTrack', trackSelect.value);
    if (musicOn) {
      stopAmbientMusic();
      startAmbientMusic();
    } else {
      updateMusicLabel();
    }
  });

  initToolbar();
  updateMetrics();
  refreshTimer();
  updateMusicLabel();
});
