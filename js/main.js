/**
 * main.js — точка входа.
 * Инициализирует игру, подвязывает все события к DOM-элементам.
 * Зависит от всех остальных модулей (должен подключаться последним).
 */

// ── Drag-to-reveal (свайп по полю) ──────────────────────────────

/**
 * Возвращает индекс ячейки под координатами экрана (x, y).
 * Использует document.elementFromPoint для нахождения DOM-элемента.
 *
 * @param {number} x
 * @param {number} y
 * @returns {number|null}
 */
function _getCellAtPoint(x, y) {
  const el   = document.elementFromPoint(x, y);
  const cell = el && el.closest('[data-idx]');
  return cell ? parseInt(cell.dataset.idx) : null;
}

/**
 * Инициализирует обработчики свайпа на сетке.
 * Pointer Events работают как для мыши, так и для тач-событий.
 */
function _initDragHandlers() {
  const grid          = document.getElementById('grid');
  let   isDragging    = false;
  const openedThisDrag = new Set(); // не открываем одну ячейку дважды за свайп

  grid.addEventListener('pointerdown', e => {
    if (G.screen !== 'game') return;

    isDragging = true;
    openedThisDrag.clear();
    grid.setPointerCapture(e.pointerId); // продолжаем получать события при выходе за границы

    const idx = _getCellAtPoint(e.clientX, e.clientY);
    if (idx !== null) { openedThisDrag.add(idx); tryOpen(idx); }

    e.preventDefault(); // запрещаем scroll во время свайпа по полю
  }, { passive: false });

  grid.addEventListener('pointermove', e => {
    if (!isDragging || G.screen !== 'game') return;

    const idx = _getCellAtPoint(e.clientX, e.clientY);
    if (idx !== null && !openedThisDrag.has(idx)) {
      openedThisDrag.add(idx);
      tryOpen(idx);
    }
  }, { passive: true });

  grid.addEventListener('pointerup',     () => { isDragging = false; });
  grid.addEventListener('pointercancel', () => { isDragging = false; });
}

// ── Модал выбора размера поля ────────────────────────────────────

function _openSizeModal() {
  const modal = document.getElementById('size-modal');
  // Подсвечиваем текущий выбранный размер
  modal.querySelectorAll('.size-opt').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.size) === G.gridSize);
  });
  modal.classList.remove('hidden');
}

function _closeSizeModal() {
  document.getElementById('size-modal').classList.add('hidden');
}

// ── Привязка событий ─────────────────────────────────────────────

function _bindEvents() {
  // Звук
  document.getElementById('snd').addEventListener('click', toggleSound);

  // Кнопка шестерёнки → модал выбора размера
  document.getElementById('btn-gear').addEventListener('click', _openSizeModal);

  // Закрытие модала по клику на backdrop
  document.getElementById('size-backdrop').addEventListener('click', _closeSizeModal);

  // Выбор размера поля
  document.querySelectorAll('.size-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      setGridSize(parseInt(btn.dataset.size));
      _closeSizeModal();
    });
  });

  // Слайдер мин
  const mrange = document.getElementById('mrange');
  mrange.addEventListener('input', () => setMines(parseInt(mrange.value)));

  // Ставка −/+
  document.getElementById('btn-minus').addEventListener('click', () => stepBet(-1));
  document.getElementById('btn-plus').addEventListener('click',  () => stepBet(1));

  // Быстрые пресеты (data-preset на кнопках)
  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.preset;
      setBet(v === 'max' ? 'max' : parseFloat(v));
    });
  });

  // Основные кнопки действий
  document.getElementById('btn-bet').addEventListener('click',     startGame);
  document.getElementById('btn-withdraw').addEventListener('click', cashOut);
  document.getElementById('btn-refresh').addEventListener('click',  goBack);
  document.getElementById('btn-back').addEventListener('click',     goBack);
  document.getElementById('btn-rebet').addEventListener('click',    rebet);

  // Свайп по полю
  _initDragHandlers();
}

// ── Инициализация ────────────────────────────────────────────────

(function init() {
  // Начальное состояние поля
  G.cells = Array.from({ length: TOTAL }, () => ({
    mine: false, open: false, explode: false,
  }));

  // Синхронизируем слайдер с начальным значением
  const mrange = document.getElementById('mrange');
  mrange.value = G.mines;
  mrange.max   = TOTAL - 1;
  mrange.style.setProperty('--pl', ((G.mines - 1) / (TOTAL - 2) * 100).toFixed(1) + '%');

  renderGrid();
  renderStrip();
  showScreen('bet');
  updateBetDisplay();
  updateBalance();

  _bindEvents();
})();
