const STORAGE_KEY = "calendar-memos-v1";

const monthTitle = document.getElementById("monthTitle");
const calendarGrid = document.getElementById("calendarGrid");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const memoInput = document.getElementById("memoInput");
const addMemoBtn = document.getElementById("addMemoBtn");
const memoList = document.getElementById("memoList");
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const todayBtn = document.getElementById("todayBtn");

let viewDate = new Date();
let selectedDate = toKey(new Date());
let memoMap = loadMemos();

renderCalendar();
renderMemoPanel();

prevMonthBtn.addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
});

todayBtn.addEventListener("click", () => {
  const today = new Date();
  viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = toKey(today);
  renderCalendar();
  renderMemoPanel();
});

addMemoBtn.addEventListener("click", addMemoFromInput);
memoInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    addMemoFromInput();
  }
});

memoList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  if (!target.dataset.memoIndex) return;

  const index = Number(target.dataset.memoIndex);
  const list = memoMap[selectedDate] || [];
  if (Number.isNaN(index) || index < 0 || index >= list.length) return;

  list.splice(index, 1);
  if (list.length === 0) {
    delete memoMap[selectedDate];
  } else {
    memoMap[selectedDate] = list;
  }

  saveMemos();
  renderCalendar();
  renderMemoPanel();
});

function addMemoFromInput() {
  const text = memoInput.value.trim();
  if (!text) return;

  if (!memoMap[selectedDate]) {
    memoMap[selectedDate] = [];
  }
  memoMap[selectedDate].push(text);
  memoInput.value = "";
  memoInput.focus();

  saveMemos();
  renderCalendar();
  renderMemoPanel();
}

function renderCalendar() {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  monthTitle.textContent = `${year}年${month + 1}月`;
  calendarGrid.innerHTML = "";

  const firstDay = new Date(year, month, 1);
  const firstWeekDay = normalizeWeekday(firstDay.getDay());
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const todayKey = toKey(new Date());

  // 6 rows * 7 columns to keep stable height.
  for (let i = 0; i < 42; i++) {
    let cellYear = year;
    let cellMonth = month;
    let dayNumber;
    let isOtherMonth = false;

    if (i < firstWeekDay) {
      dayNumber = daysInPrevMonth - firstWeekDay + i + 1;
      cellMonth = month - 1;
      isOtherMonth = true;
    } else if (i >= firstWeekDay + daysInMonth) {
      dayNumber = i - (firstWeekDay + daysInMonth) + 1;
      cellMonth = month + 1;
      isOtherMonth = true;
    } else {
      dayNumber = i - firstWeekDay + 1;
    }

    const cellDate = new Date(cellYear, cellMonth, dayNumber);
    const cellKey = toKey(cellDate);
    const memos = memoMap[cellKey] || [];

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";
    if (isOtherMonth) {
      cell.classList.add("other-month");
    }
    if (cellKey === todayKey) {
      cell.classList.add("today");
    }
    if (cellKey === selectedDate) {
      cell.classList.add("selected");
    }

    cell.innerHTML = `
      <div class="day-number">${dayNumber}</div>
      ${memos.length > 0 ? `<div class="memo-dot" aria-hidden="true"></div>` : ""}
      ${memos.length > 0 ? `<div class="day-preview">${escapeHtml(memos[0])}</div>` : ""}
    `;

    cell.addEventListener("click", () => {
      selectedDate = cellKey;
      if (cellDate.getMonth() !== viewDate.getMonth() || cellDate.getFullYear() !== viewDate.getFullYear()) {
        viewDate = new Date(cellDate.getFullYear(), cellDate.getMonth(), 1);
      }
      renderCalendar();
      renderMemoPanel();
      memoInput.focus();
    });

    calendarGrid.appendChild(cell);
  }
}

function renderMemoPanel() {
  selectedDateLabel.textContent = formatDisplayDate(selectedDate);
  const list = memoMap[selectedDate] || [];

  if (list.length === 0) {
    memoList.innerHTML = `<li class="empty-tip">当前日期还没有备忘，输入后按 Enter 即可添加。</li>`;
    return;
  }

  memoList.innerHTML = list
    .map(
      (memo, index) => `
      <li class="memo-item">
        <span class="memo-text">${escapeHtml(memo)}</span>
        <button class="delete-memo-btn" data-memo-index="${index}" aria-label="删除该备忘">删除</button>
      </li>
    `
    )
    .join("");
}

function normalizeWeekday(jsDay) {
  // JS: Sunday=0, Monday=1 ...; we want Monday=0.
  return (jsDay + 6) % 7;
}

function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateKey) {
  const [y, m, d] = dateKey.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

function loadMemos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch (error) {
    console.error("读取本地备忘失败:", error);
    return {};
  }
}

function saveMemos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memoMap));
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
