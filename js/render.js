/**
 * render.js — все функции обновления DOM.
 * Не содержит игровой логики — только «что показать».
 * Зависит от: config.js (G, TOTAL), math.js (calcMultiplier, fmtInt, fmtDec, fmtFull)
 */

// ── Toast-уведомление ────────────────────────────────────────────

/**
 * Показывает всплывающее сообщение и скрывает его через 2.5 с.
 *
 * @param {string} msg
 * @param {string} [color] — CSS-цвет (#32c878 = зелёный, #f55 = красный)
 */
function showToast(msg, color = '#32c878') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.cssText = `color:${color};border:1px solid ${color}44;background:${color}1a;`;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2500);
}

// ── Полоса множителей ────────────────────────────────────────────

/** Перерисовывает горизонтальную полосу с шагами и множителями */
function renderStrip() {
  const container = document.getElementById('mult-strip');
  const safeCount = TOTAL - G.mines;
  const visible   = Math.min(safeCount, 12);

  container.innerHTML = '';

  for (let i = 1; i <= visible; i++) {
    const m   = calcMultiplier(i, G.mines);
    const tag = document.createElement('div');
    tag.className = 'mtag' + (G.opened === i ? ' active' : '');
    tag.innerHTML =
      `<div class="mtag-top"><span class="mtag-star">★</span><span class="mtag-n">${i}</span></div>` +
      `<span class="mtag-x">x${m.toFixed(2)}</span>`;
    container.appendChild(tag);
  }

  // Прокручиваем активный шаг в видимую область
  const active = container.querySelector('.active');
  if (active) active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

// ── Вспомогательные функции для ячеек ───────────────────────────

function _cellClass(cell) {
  if (!cell.open) return 'closed';
  if (cell.mine)  return cell.explode ? 'mine-hit' : 'mine-show';
  return 'gem';
}

function _cellIcon(cell) {
  if (!cell.open) return '♡';
  if (cell.mine)  return '💣';
  return '💎';
}

// ── Игровое поле ─────────────────────────────────────────────────

/** Полная отрисовка сетки (размер задаётся G.gridSize) */
function renderGrid() {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  grid.dataset.size = G.gridSize; // CSS использует этот атрибут для размера ячеек

  for (let row = 0; row < G.gridSize; row++) {
    const rowEl = document.createElement('div');
    rowEl.className = 'grow';

    for (let col = 0; col < G.gridSize; col++) {
      const idx  = row * G.gridSize + col;
      const cell = G.cells[idx] || { mine: false, open: false };
      const el   = document.createElement('div');

      el.className   = 'cell ' + _cellClass(cell);
      el.dataset.idx = idx;
      el.innerHTML   = `<span class="cico">${_cellIcon(cell)}</span>`;

      rowEl.appendChild(el);
    }
    grid.appendChild(rowEl);
  }
}

/**
 * Обновляет одну ячейку без полной перерисовки поля.
 * Используется при открытии, чтобы не мигало весь грид.
 *
 * @param {number} idx — индекс ячейки 0..24
 */
function refreshCell(idx) {
  const cell = G.cells[idx];
  const el   = document.querySelector(`.cell[data-idx="${idx}"]`);
  if (!el) return;

  el.className = 'cell ' + _cellClass(cell);
  el.querySelector('.cico').textContent = _cellIcon(cell);
}

// ── Числовые отображения ─────────────────────────────────────────

function updateBalance() {
  document.getElementById('bal-main').textContent = fmtInt(G.bal);
  document.getElementById('bal-dec').textContent  = '.' + fmtDec(G.bal);
}

function updateBetDisplay() {
  document.getElementById('bp-int').textContent = fmtInt(G.bet);
  document.getElementById('bp-dec').textContent = fmtDec(G.bet);
}

function updateWithdrawal() {
  document.getElementById('wm').textContent = fmtInt(G.winAmt);
  document.getElementById('wd').textContent = '.' + fmtDec(G.winAmt);
}

// ── Переключение экранов ─────────────────────────────────────────

/**
 * Показывает нужный экран, скрывает остальные.
 * Поле (#field-wrap) остаётся на месте — меняется только нижняя панель.
 *
 * @param {'bet'|'game'|'over'} screen
 */
function showScreen(screen) {
  document.getElementById('bet-panel').classList.toggle('hidden', screen !== 'bet');
  document.getElementById('field-wrap').classList.toggle('faded',  screen === 'bet');
  document.getElementById('game-ctrl').classList.toggle('on',      screen === 'game');
  document.getElementById('over-ctrl').classList.toggle('on',      screen === 'over');

  if (screen === 'over') {
    document.getElementById('rb-m').textContent = fmtInt(G.bet);
    document.getElementById('rb-d').textContent = '.' + fmtDec(G.bet);
  }
}
