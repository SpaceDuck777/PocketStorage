/**
 * sound.js — обёртка над Web Audio API.
 * AudioContext создаётся лениво (первое взаимодействие пользователя).
 * Зависит от: config.js (G.sound)
 */

let _audioCtx = null;

function _getCtx() {
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return _audioCtx;
}

/**
 * Воспроизводит тон через Web Audio API.
 *
 * @param {number} freq     — частота в Гц
 * @param {number} dur      — длительность в секундах
 * @param {string} type     — тип волны: 'sine' | 'square' | 'sawtooth' | 'triangle'
 * @param {number} vol      — громкость 0..1
 */
function _tone(freq, dur, type = 'sine', vol = 0.14) {
  if (!G.sound) return;
  try {
    const ctx  = _getCtx();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type          = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (_) {
    // AudioContext может быть заблокирован до первого жеста
  }
}

/**
 * Воспроизводит именованный игровой звук.
 *
 * @param {'gem'|'boom'|'win'|'start'} type
 */
function playSound(type) {
  switch (type) {
    case 'gem':
      _tone(880, 0.10, 'sine', 0.12);
      setTimeout(() => _tone(1100, 0.08, 'sine', 0.08), 80);
      break;
    case 'boom':
      _tone(80, 0.45, 'sawtooth', 0.22);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) =>
        setTimeout(() => _tone(f, 0.2, 'sine', 0.1), i * 80));
      break;
    case 'start':
      _tone(440, 0.1, 'sine', 0.1);
      break;
  }
}

/** Переключает звук и обновляет кнопку-тоггл */
function toggleSound() {
  G.sound = !G.sound;
  document.getElementById('snd').classList.toggle('on', G.sound);
  document.getElementById('snd-knob').textContent = G.sound ? '🔊' : '🔇';
}
