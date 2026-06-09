/**
 * math.js — чистые математические функции без побочных эффектов.
 * Зависит от: config.js (TOTAL, HOUSE)
 */

/**
 * Вычисляет множитель выплаты за открытие `step` безопасных ячеек.
 * Формула основана на гипергеометрическом распределении.
 *
 * @param {number} step  — количество открытых безопасных ячеек
 * @param {number} mines — количество мин на поле
 * @returns {number}
 */
function calcMultiplier(step, mines) {
  const safe = TOTAL - mines;
  if (step <= 0) return 1;
  if (step > safe) return 0;

  let numerator   = 1;
  let denominator = 1;

  for (let i = 0; i < step; i++) {
    numerator   *= (TOTAL - i);
    denominator *= (safe  - i);
  }

  return (numerator / denominator) * HOUSE;
}

/**
 * Возвращает текстовую метку риска в зависимости от числа мин.
 *
 * @param {number} mines
 * @returns {string}
 */
function getRiskLabel(mines) {
  if (mines <=  3) return 'Низкий';
  if (mines <=  8) return 'Средний';
  if (mines <= 15) return 'Высокий';
  return 'Экстремальный';
}

// ── Форматирование чисел ─────────────────────────────────────────

/** Целая часть числа с разделителями тысяч */
function fmtInt(n)  { return Math.floor(n).toLocaleString('ru-RU'); }

/** Два знака после запятой в виде строки ("05", "50") */
function fmtDec(n)  { return ('0' + Math.round((n % 1) * 100)).slice(-2); }

/** Полное число: "1 234.56" */
function fmtFull(n) { return fmtInt(n) + '.' + fmtDec(n); }
