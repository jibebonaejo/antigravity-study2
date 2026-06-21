// 1. Constants & Emotion Config
const EMOTIONS = {
  joy: { label: '기쁨', emoji: '😊', color: '#FFF3C4' },
  sad: { label: '우울함', emoji: '😞', color: '#D4E2FC' },
  tired: { label: '피곤함', emoji: '😪', color: '#E8DBFC' },
  neutral: { label: '그저 그럼', emoji: '😐', color: '#ECEFF1' },
  anxious: { label: '불안함', emoji: '😟', color: '#FCE4EC' },
  calm: { label: '평온함', emoji: '😌', color: '#E8F5E9' }
};

const STORAGE_KEY = 'gratitude_journals';

// 2. Application State
let currentDate = new Date(); // Represents active calendar month
let activeTab = 'calendar';   // 'calendar' | 'list'
let selectedDate = null;      // 'YYYY-MM-DD'
let selectedEmotion = null;   // Active emotion key in form

// 3. LocalStorage CRUD Helpers
function getJournals() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return parsed.sort((a, b) => new Date(b.date) - new Date(a.date));
  } catch (e) {
    console.error('Failed to parse journals from storage:', e);
    return [];
  }
}

function saveJournal(date, emotion, gratitude_1, gratitude_2, gratitude_3) {
  const journals = getJournals();
  const index = journals.findIndex(j => j.date === date);
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const payload = {
    id: index !== -1 ? journals[index].id : Date.now(),
    date,
    emotion,
    gratitude_1,
    gratitude_2,
    gratitude_3,
    created_at: index !== -1 ? journals[index].created_at : nowStr,
    updated_at: nowStr
  };

  if (index !== -1) {
    journals[index] = payload;
  } else {
    journals.push(payload);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(journals));
}

function deleteJournal(date) {
  const journals = getJournals();
  const filtered = journals.filter(j => j.date !== date);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

// 4. DOM Elements Caching
const tabCalendarBtn = document.getElementById('tab-calendar-btn');
const tabListBtn = document.getElementById('tab-list-btn');
const calendarView = document.getElementById('calendar-view');
const listView = document.getElementById('list-view');

const calendarGrid = document.getElementById('calendar-grid');
const calendarTitle = document.getElementById('calendar-title');
const calPrevBtn = document.getElementById('cal-prev-btn');
const calNextBtn = document.getElementById('cal-next-btn');
const journalListCards = document.getElementById('journal-list-cards');

const journalModal = document.getElementById('journal-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalDate = document.getElementById('modal-date');
const modalSubtitle = document.getElementById('modal-subtitle');
const modalError = document.getElementById('modal-error');

const modalViewMode = document.getElementById('modal-view-mode');
const modalViewEmoji = document.getElementById('modal-view-emoji');
const modalViewEmotionName = document.getElementById('modal-view-emotion-name');
const modalViewEmotion = document.getElementById('modal-view-emotion');
const modalViewGrat1 = document.getElementById('modal-view-gratitude-1');
const modalViewGrat2 = document.getElementById('modal-view-gratitude-2');
const modalViewGrat3 = document.getElementById('modal-view-gratitude-3');

const modalEditBtn = document.getElementById('modal-edit-btn');
const modalDeleteBtn = document.getElementById('modal-delete-btn');

const modalFormMode = document.getElementById('modal-form-mode');
const inputGrat1 = document.getElementById('input-gratitude-1');
const inputGrat2 = document.getElementById('input-gratitude-2');
const inputGrat3 = document.getElementById('input-gratitude-3');
const charCounter1 = document.getElementById('char-counter-1');
const charCounter2 = document.getElementById('char-counter-2');
const charCounter3 = document.getElementById('char-counter-3');
const modalFormCancelBtn = document.getElementById('modal-form-cancel-btn');
const modalSubmitBtn = document.getElementById('modal-submit-btn');

// 5. Utility Date Helper
function formatDateString(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 6. View Rendering Functions
function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Set month title header
  calendarTitle.textContent = `${year}년 ${month + 1}월`;

  // Clear Grid
  calendarGrid.innerHTML = '';

  // Render Weekday headers
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  weekdays.forEach(day => {
    const dayDiv = document.createElement('div');
    dayDiv.className = 'calendar-weekday';
    dayDiv.textContent = day;
    calendarGrid.appendChild(dayDiv);
  });

  // Calculate days in month and starting day offset
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  // Create journals lookup map
  const journals = getJournals();
  const journalsMap = {};
  journals.forEach(j => {
    journalsMap[j.date] = j;
  });

  const today = new Date();
  const todayStr = formatDateString(today.getFullYear(), today.getMonth(), today.getDate());

  // Padding empty cells
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-cell empty';
    calendarGrid.appendChild(emptyCell);
  }

  // Active day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDateString(year, month, day);
    const journal = journalsMap[dateStr];
    const isToday = dateStr === todayStr;

    const cell = document.createElement('button');
    cell.className = 'calendar-cell';
    if (isToday) cell.classList.add('today');
    
    // Day Label
    const dateSpan = document.createElement('span');
    dateSpan.className = 'calendar-cell-date';
    dateSpan.textContent = day;
    cell.appendChild(dateSpan);

    // Apply color and emoji if diary exists
    if (journal && EMOTIONS[journal.emotion]) {
      cell.classList.add('has-journal');
      const emotionData = EMOTIONS[journal.emotion];
      cell.style.backgroundColor = emotionData.color;

      const emojiSpan = document.createElement('span');
      emojiSpan.className = 'calendar-cell-emoji';
      emojiSpan.textContent = emotionData.emoji;
      emojiSpan.title = emotionData.label;
      cell.appendChild(emojiSpan);
    }

    // Spacer
    const spacer = document.createElement('div');
    spacer.style.height = '1.2rem';
    cell.appendChild(spacer);

    // Add click handler
    cell.addEventListener('click', () => {
      openModal(dateStr);
    });

    calendarGrid.appendChild(cell);
  }
}

function renderList() {
  const journals = getJournals();
  journalListCards.innerHTML = '';

  if (journals.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'list-empty-state';
    emptyDiv.innerHTML = `
      <span class="list-empty-emoji">📝</span>
      <p class="list-empty-text">아직 작성된 일기가 없어요.</p>
      <p style="font-size: 0.85rem; margin-top: 4px;">달력에서 날짜를 눌러 첫 감사일기를 남겨보세요!</p>
    `;
    journalListCards.appendChild(emptyDiv);
    return;
  }

  journals.forEach(journal => {
    const emotionData = EMOTIONS[journal.emotion];
    const card = document.createElement('div');
    card.className = 'journal-card';
    card.addEventListener('click', () => openModal(journal.date));

    let emotionBadgeHtml = '';
    if (emotionData) {
      emotionBadgeHtml = `
        <span class="journal-card-emotion-badge" style="background-color: ${emotionData.color}">
          <span>${emotionData.emoji}</span>
          <span>${emotionData.label}</span>
        </span>
      `;
    }

    card.innerHTML = `
      <div class="journal-card-header">
        <span class="journal-card-date">${journal.date}</span>
        ${emotionBadgeHtml}
      </div>
      <div class="journal-card-content">
        <div class="journal-card-item">
          <span class="journal-card-item-num">1</span>
          <span>${escapeHtml(journal.gratitude_1)}</span>
        </div>
        <div class="journal-card-item">
          <span class="journal-card-item-num">2</span>
          <span>${escapeHtml(journal.gratitude_2)}</span>
        </div>
        <div class="journal-card-item">
          <span class="journal-card-item-num">3</span>
          <span>${escapeHtml(journal.gratitude_3)}</span>
        </div>
      </div>
    `;

    journalListCards.appendChild(card);
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// 7. Modal Flow Control
function openModal(dateStr) {
  selectedDate = dateStr;
  modalDate.textContent = dateStr;
  modalError.classList.add('hidden');
  
  const journals = getJournals();
  const journal = journals.find(j => j.date === dateStr);

  if (journal) {
    // 1. Show View Mode
    modalSubtitle.textContent = '오늘의 기록';
    modalViewMode.classList.remove('hidden');
    modalFormMode.classList.add('hidden');

    const emotionData = EMOTIONS[journal.emotion];
    if (emotionData) {
      modalViewEmoji.textContent = emotionData.emoji;
      modalViewEmotionName.textContent = emotionData.label;
      modalViewEmotion.style.backgroundColor = emotionData.color;
    }

    modalViewGrat1.textContent = journal.gratitude_1;
    modalViewGrat2.textContent = journal.gratitude_2;
    modalViewGrat3.textContent = journal.gratitude_3;
  } else {
    // 2. Show Create Mode
    enterFormMode(true);
  }

  journalModal.classList.remove('hidden');
}

function closeModal() {
  journalModal.classList.add('hidden');
  selectedDate = null;
  selectedEmotion = null;
  
  // Reset Form
  inputGrat1.value = '';
  inputGrat2.value = '';
  inputGrat3.value = '';
  updateCharCounter(inputGrat1, charCounter1);
  updateCharCounter(inputGrat2, charCounter2);
  updateCharCounter(inputGrat3, charCounter3);
  
  document.querySelectorAll('.emotion-btn').forEach(btn => {
    btn.classList.remove('active');
    btn.style.backgroundColor = 'transparent';
  });
}

function enterFormMode(isNew = false) {
  modalSubtitle.textContent = isNew ? '새 감사일기 작성' : '감사일기 수정';
  modalViewMode.classList.add('hidden');
  modalFormMode.classList.remove('hidden');
  modalSubmitBtn.textContent = isNew ? '기록하기' : '수정 완료';

  const journals = getJournals();
  const journal = journals.find(j => j.date === selectedDate);

  if (journal) {
    // Populate form with existing data
    selectedEmotion = journal.emotion;
    inputGrat1.value = journal.gratitude_1;
    inputGrat2.value = journal.gratitude_2;
    inputGrat3.value = journal.gratitude_3;

    // Highlight emotion button
    document.querySelectorAll('.emotion-btn').forEach(btn => {
      const emoKey = btn.dataset.emotion;
      if (emoKey === selectedEmotion) {
        btn.classList.add('active');
        btn.style.backgroundColor = EMOTIONS[emoKey].color;
      } else {
        btn.classList.remove('active');
        btn.style.backgroundColor = 'transparent';
      }
    });
  } else {
    // Reset Form
    selectedEmotion = null;
    inputGrat1.value = '';
    inputGrat2.value = '';
    inputGrat3.value = '';
    
    document.querySelectorAll('.emotion-btn').forEach(btn => {
      btn.classList.remove('active');
      btn.style.backgroundColor = 'transparent';
    });
  }

  updateCharCounter(inputGrat1, charCounter1);
  updateCharCounter(inputGrat2, charCounter2);
  updateCharCounter(inputGrat3, charCounter3);
}

function updateCharCounter(inputElement, counterElement) {
  const len = inputElement.value.length;
  counterElement.textContent = `${len}/100자`;
  if (len >= 95) {
    counterElement.classList.add('warning');
  } else {
    counterElement.classList.remove('warning');
  }
}

// 8. Tab Switch Controller
function switchTab(tabName) {
  activeTab = tabName;
  if (activeTab === 'calendar') {
    tabCalendarBtn.classList.add('active');
    tabListBtn.classList.remove('active');
    calendarView.classList.remove('hidden');
    listView.classList.add('hidden');
    renderCalendar();
  } else {
    tabCalendarBtn.classList.remove('active');
    tabListBtn.classList.add('active');
    calendarView.classList.add('hidden');
    listView.classList.remove('hidden');
    renderList();
  }
}

// 9. Event Listeners Initialization
function init() {
  // A. Tab Toggle Listeners
  tabCalendarBtn.addEventListener('click', () => switchTab('calendar'));
  tabListBtn.addEventListener('click', () => switchTab('list'));

  // B. Calendar Navigations
  calPrevBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
  });

  calNextBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
  });

  // C. Modal Actions
  modalCloseBtn.addEventListener('click', closeModal);
  journalModal.addEventListener('click', (e) => {
    if (e.target === journalModal) {
      closeModal();
    }
  });

  modalEditBtn.addEventListener('click', () => enterFormMode(false));
  
  modalDeleteBtn.addEventListener('click', () => {
    if (confirm('정말 이 감사일기를 삭제하시겠습니까?')) {
      deleteJournal(selectedDate);
      closeModal();
      if (activeTab === 'calendar') renderCalendar();
      else renderList();
    }
  });

  modalFormCancelBtn.addEventListener('click', () => {
    const journals = getJournals();
    const exists = journals.some(j => j.date === selectedDate);
    if (exists) {
      // Return to view mode
      openModal(selectedDate);
    } else {
      closeModal();
    }
  });

  // D. Character Counter Live Listeners
  inputGrat1.addEventListener('input', () => updateCharCounter(inputGrat1, charCounter1));
  inputGrat2.addEventListener('input', () => updateCharCounter(inputGrat2, charCounter2));
  inputGrat3.addEventListener('input', () => updateCharCounter(inputGrat3, charCounter3));

  // E. Emotion Selection Handling
  document.querySelectorAll('.emotion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const emoKey = btn.dataset.emotion;
      selectedEmotion = emoKey;

      // Reset and highlight selected
      document.querySelectorAll('.emotion-btn').forEach(b => {
        b.classList.remove('active');
        b.style.backgroundColor = 'transparent';
      });
      btn.classList.add('active');
      btn.style.backgroundColor = EMOTIONS[emoKey].color;
    });
  });

  // F. Form Submit Handling
  modalFormMode.addEventListener('submit', (e) => {
    e.preventDefault();
    modalError.classList.add('hidden');

    if (!selectedEmotion) {
      modalError.textContent = '⚠️ 오늘 하루의 감정을 선택해주세요.';
      modalError.classList.remove('hidden');
      return;
    }

    const g1 = inputGrat1.value.trim();
    const g2 = inputGrat2.value.trim();
    const g3 = inputGrat3.value.trim();

    if (!g1 || !g2 || !g3) {
      modalError.textContent = '⚠️ 감사한 점 3가지를 모두 작성해주세요.';
      modalError.classList.remove('hidden');
      return;
    }

    saveJournal(selectedDate, selectedEmotion, g1, g2, g3);
    closeModal();
    
    if (activeTab === 'calendar') renderCalendar();
    else renderList();
  });

  // G. Draw First Screen
  renderCalendar();
}

// Start
document.addEventListener('DOMContentLoaded', init);
