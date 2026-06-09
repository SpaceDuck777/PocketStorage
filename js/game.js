/**
 * game.js — вся игровая логика.
 * Не трогает DOM напрямую — делегирует render.js.
 * Зависит от: config.js, math.js, sound.js, render.js
 */

// ── Вспомогательные функции ──────────────────────────────────────

/** Случайно расставляет мины по полю */
function _placeMines() {
  G.cells = Array.from({ length: TOTAL }, () => ({
    mine:    false,
    open:    false,
    explode: false,
  }));

  let placed = 0;
  while (placed < G.mines) {
    const pos = Math.floor(Math.random() * TOTAL);
    if (!G.cells[pos].mine) {
      G.cells[pos].mine = true;
      placed++;
    }
  }
}

/** Открывает все ещё закрытые мины (анимация конца раунда) */
function _revealAllMines() {
  G.cells.forEach((cell, idx) => {
    if (cell.mine && !cell.open) {
      cell.open = true;
      refreshCell(idx);
    }
  });
}

// ── Основные действия ────────────────────────────────────────────

/**
 * Пробует открыть ячейку с индексом idx.
 * Вызывается как при тапе, так и при свайпе.
 *
 * @param {number} idx — индекс ячейки 0..24
 */
function tryOpen(idx) {
  if (G.screen !== 'game') return;

  const cell = G.cells[idx];
  if (cell.open) return;

  cell.open = true;

  if (cell.mine) {
    cell.explode = true;
    refreshCell(idx);
    playSound('boom');

    // Короткая задержка: игрок видит взрыв, затем — все мины
    setTimeout(() => {
      _revealAllMines();
      G.screen = 'over';
      showScreen('over');
    }, 220);

  } else {
    G.opened++;
    G.winAmt = G.bet * calcMultiplier(G.opened, G.mines);

    refreshCell(idx);
    updateWithdrawal();
    renderStrip();
    playSound('gem');

    // Авто-выигрыш: все безопасные ячейки открыты
    if (G.opened >= TOTAL - G.mines) cashOut();
  }
}

/**
 * Начинает новый раунд: списывает ставку, расставляет мины.
 */
function startGame() {
  if (G.bet > G.bal) {
    showToast('Недостаточно средств!', '#f55');
    return;
  }

  G.bal    -= G.bet;
  G.opened  = 0;
  G.winAmt  = 0;

  _placeMines();
  G.screen = 'game';

  updateBalance();
  renderGrid();
  renderStrip();
  updateWithdrawal();
  showScreen('game');
  playSound('start');
}

/**
 * Выводит текущий выигрыш и завершает раунд.
 */
function cashOut() {
  if (G.screen !== 'game') return;

  const win = Math.round(G.winAmt * 100) / 100;
  G.bal += win;
  updateBalance();

  _revealAllMines();

  G.screen = 'over';
  showScreen('over');

  if (win > 0) showToast('+' + fmtFull(win) + ' SUM', '#32c878');
  playSound('win');
}

/**
 * Повторяет раунд с той же ставкой (кнопка «Rebet»).
 */
function rebet() {
  if (G.bet > G.bal) { goBack(); return; }

  G.bal    -= G.bet;
  G.opened  = 0;
  G.winAmt  = 0;

  _placeMines();
  G.screen = 'game';

  updateBalance();
  renderGrid();
  renderStrip();
  updateWithdrawal();
  showScreen('game');
  playSound('start');
}

/**
 * Возвращает игрока на экран ставки (кнопка «Панель ставки» / иконка обновления).
 */
function goBack() {
  G.screen  = 'bet';
  G.opened  = 0;
  G.cells   = Array.from({ length: TOTAL }, () => ({
    mine: false, open: false, explode: false,
  }));

  renderGrid();
  renderStrip();
  showScreen('bet');
}

// ── Управление ставкой ───────────────────────────────────────────

/**
 * Переключает ставку на один шаг из BET_STEPS.
 *
 * @param {1|-1} dir — +1 увеличить, -1 уменьшить
 */
function stepBet(dir) {
  const idx = BET_STEPS.findIndex(v => v >= G.bet);

  if (dir > 0) {
    G.bet = (idx === -1 || idx >= BET_STEPS.length - 1)
      ? BET_STEPS[BET_STEPS.length - 1]
      : BET_STEPS[Math.max(0, idx) + 1];
  } else {
    const ci = BET_STEPS.findIndex(v => v >= G.bet);
    G.bet = ci > 0 ? BET_STEPS[ci - 1] : BET_STEPS[0];
  }

  updateBetDisplay();
}

/**
 * Устанавливает ставку напрямую (пресеты и MAX).
 *
 * @param {number|'max'} value
 */
function setBet(value) {
  G.bet = (value === 'max') ? Math.floor(G.bal) : value;
  updateBetDisplay();
}

/**
 * Обновляет количество мин и пересчитывает интерфейс.
 *
 * @param {number} count — новое число мин (1 .. TOTAL-1)
 */
function setMines(count) {
  const maxMines = TOTAL - 1;
  G.mines = Math.min(count, maxMines);

  const pct = ((G.mines - 1) / (maxMines - 1) * 100).toFixed(1) + '%';
  document.getElementById('mrange').style.setProperty('--pl', pct);
  document.getElementById('bp-mval').textContent  = G.mines;
  document.getElementById('st-mines').textContent = G.mines;
  document.getElementById('st-safe').textContent  = TOTAL - G.mines;
  document.getElementById('bp-risk').textContent  = getRiskLabel(G.mines);

  renderStrip();
}

/**
 * Меняет размер поля (5 | 10 | 20).
 * Переводит игру на экран ставки и сбрасывает поле.
 *
 * @param {5|10|20} size
 */
function setGridSize(size) {
  G.gridSize = size;
  TOTAL      = size * size;

  // Мин не может быть больше TOTAL-1
  G.mines = Math.min(G.mines, TOTAL - 1);

  // Обновляем слайдер мин
  const mrange = document.getElementById('mrange');
  mrange.max   = TOTAL - 1;
  mrange.value = G.mines;

  // Обновляем стат-бар и панель
  document.getElementById('bp-mval').textContent  = G.mines;
  document.getElementById('st-mines').textContent = G.mines;
  document.getElementById('st-safe').textContent  = TOTAL - G.mines;
  document.getElementById('bp-risk').textContent  = getRiskLabel(G.mines);

  const pct = ((G.mines - 1) / (TOTAL - 2) * 100).toFixed(1) + '%';
  mrange.style.setProperty('--pl', pct);

  // Сбрасываем поле на стартовый экран
  goBack();
}
