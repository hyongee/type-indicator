// ======================
// Question Data
// ======================
const questions = [
  {
    id: 1,
    text: '単純明快なアイデアよりも、複雑で斬新なアイデアのほうがワクワクする。',
    reverse: false
  },
  {
    id: 2,
    text: 'まず全体像を把握してからでないと手を動かしにくい。',
    reverse: true // 逆転採点
  },
  {
    id: 3,
    text: '不確実なままでも、とりあえず作り始めるほうが性に合う。',
    reverse: false
  },
  {
    id: 4,
    text: '周囲の合意が得られていないと前に進みにくい。',
    reverse: true // 逆転採点
  },
  {
    id: 5,
    text: '学ぶときは実際に手を動かすより、資料を読み込むほうが多い。',
    reverse: true // 逆転採点
  },
  {
    id: 6,
    text: '複数案があるときは、最初の直感を信じることが多い。',
    reverse: false
  }
];

// ======================
// Result Types (最大100字の説明付き)
// ======================
const resultTypes = {
  A: {
    name: 'スプリンター',
    description: '直感を起点に素早く動き、試行の中で学習するタイプ。迷いを減らす環境で力を発揮し、小さな達成を連続させて前進する。完了基準を明確にすると走り切りやすい。',
    suggestions: [
      '最初の一歩を早める',
      '短い区切りで進捗確認',
      '捨てられる試作'
    ]
  },
  B: {
    name: 'ナビゲーター',
    description: '全体像と情報整理を重視し、確度を上げてから進むタイプ。道筋が見えると安定して進行できる。細部を決めすぎず余白を残すと柔軟性が増す。',
    suggestions: [
      '見取り図作成',
      '仮決め活用',
      '定期リフレクション'
    ]
  },
  C: {
    name: 'クラフター',
    description: '手を動かして理解を深める実践型。プロトタイプを早く出し、学びを記録するほど加速。捨てやすい構成と小さな検証が相性良い。',
    suggestions: [
      '小刻み検証',
      'ログ化',
      '捨てる勇気'
    ]
  },
  D: {
    name: 'ハーモナイザー',
    description: '関係者の視点をつなげ、整合を取りながら進める調停型。役割と決定の責任範囲が明確になると強い。合意形成の締切を置くと前進が安定。',
    suggestions: [
      '視座並べ',
      '決定役の明確化',
      '締切の設置'
    ]
  }
};

// ======================
// State Management
// ======================
const state = {
  currentScreen: 'landing', // 'landing', 'wizard', 'result'
  currentQuestion: 0,
  answers: {} // { questionId: value }
};

// ======================
// DOM Elements
// ======================
const screens = {
  landing: document.getElementById('landing'),
  wizard: document.getElementById('wizard'),
  result: document.getElementById('result')
};

const elements = {
  startBtn: document.getElementById('start-btn'),
  prevBtn: document.getElementById('prev-btn'),
  nextBtn: document.getElementById('next-btn'),
  retryBtn: document.getElementById('retry-btn'),
  questionText: document.getElementById('question-text'),
  currentQ: document.getElementById('current-q'),
  warningMsg: document.getElementById('warning-msg'),
  progressBar: document.querySelector('.progress-bar'),
  progressWrapper: document.querySelector('.progress-wrapper'),
  answerOptions: document.getElementById('answer-options'),
  resultType: document.getElementById('result-type'),
  resultDesc: document.getElementById('result-desc'),
  suggestionList: document.getElementById('suggestion-list')
};

// ======================
// Screen Navigation
// ======================
function showScreen(screenName) {
  // Hide all screens
  Object.values(screens).forEach(screen => {
    screen.classList.remove('active');
  });

  // Show target screen
  screens[screenName].classList.add('active');
  state.currentScreen = screenName;

  // Update browser history
  const url = new URL(window.location);
  url.searchParams.set('screen', screenName);
  if (screenName === 'wizard') {
    url.searchParams.set('q', state.currentQuestion + 1);
  } else {
    url.searchParams.delete('q');
  }
  history.pushState({ screen: screenName, question: state.currentQuestion }, '', url);
}

// ======================
// Question Rendering
// ======================
function renderQuestion() {
  const question = questions[state.currentQuestion];

  // Update question text
  elements.questionText.textContent = question.text;

  // Update progress
  const progress = ((state.currentQuestion + 1) / questions.length) * 100;
  elements.progressBar.style.setProperty('--progress-width', `${progress}%`);
  elements.progressWrapper.setAttribute('aria-valuenow', state.currentQuestion + 1);
  elements.currentQ.textContent = state.currentQuestion + 1;

  // Clear previous selection
  const optionButtons = elements.answerOptions.querySelectorAll('.option-btn');
  optionButtons.forEach(btn => {
    btn.classList.remove('selected');
    btn.setAttribute('aria-checked', 'false');
  });

  // Restore previous answer if exists
  const previousAnswer = state.answers[question.id];
  if (previousAnswer !== undefined) {
    const selectedBtn = Array.from(optionButtons).find(
      btn => parseInt(btn.dataset.value) === previousAnswer
    );
    if (selectedBtn) {
      selectedBtn.classList.add('selected');
      selectedBtn.setAttribute('aria-checked', 'true');
    }
  }

  // Update navigation buttons
  elements.prevBtn.disabled = state.currentQuestion === 0;
  elements.nextBtn.textContent = state.currentQuestion === questions.length - 1 ? '結果を見る' : '次へ';

  // Clear warning
  elements.warningMsg.textContent = '';
}

// ======================
// Answer Selection
// ======================
function selectAnswer(value) {
  const question = questions[state.currentQuestion];
  state.answers[question.id] = value;

  // Update UI
  const optionButtons = elements.answerOptions.querySelectorAll('.option-btn');
  optionButtons.forEach(btn => {
    const isSelected = parseInt(btn.dataset.value) === value;
    btn.classList.toggle('selected', isSelected);
    btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
  });

  // Clear warning
  elements.warningMsg.textContent = '';

  // Auto-advance to next question (as per spec: 5択選択後に自動でNextを押したことにする)
  setTimeout(() => {
    goNext();
  }, 300); // Small delay for user feedback
}

// ======================
// Navigation Functions
// ======================
function goNext() {
  const question = questions[state.currentQuestion];

  // Check if answered
  if (state.answers[question.id] === undefined) {
    elements.warningMsg.textContent = '回答を選択してください';
    return;
  }

  // Last question -> show result
  if (state.currentQuestion === questions.length - 1) {
    showResult();
    return;
  }

  // Move to next question
  state.currentQuestion++;
  renderQuestion();
}

function goPrev() {
  if (state.currentQuestion > 0) {
    state.currentQuestion--;
    renderQuestion();
  }
}

// ======================
// Scoring & Result Calculation
// ======================
function calculateResult() {
  let totalScore = 0;

  questions.forEach(question => {
    const rawAnswer = state.answers[question.id];
    if (rawAnswer !== undefined) {
      // Apply reverse scoring if needed
      const score = question.reverse ? -rawAnswer : rawAnswer;
      totalScore += score;
    }
  });

  // Map score to result type (4-way split)
  // Possible range: -12 to +12
  // A: 6 to 12 (highest)
  // B: 0 to 5
  // C: -6 to -1
  // D: -12 to -7 (lowest)

  if (totalScore >= 6) {
    return 'A';
  } else if (totalScore >= 0) {
    return 'B';
  } else if (totalScore >= -6) {
    return 'C';
  } else {
    return 'D';
  }
}

function showResult() {
  const resultKey = calculateResult();
  const result = resultTypes[resultKey];

  // Update result screen
  elements.resultType.textContent = `${resultKey}：${result.name}`;
  elements.resultDesc.textContent = result.description;

  // Update suggestions
  elements.suggestionList.innerHTML = '';
  result.suggestions.forEach(suggestion => {
    const li = document.createElement('li');
    li.textContent = suggestion;
    elements.suggestionList.appendChild(li);
  });

  // Show result screen
  showScreen('result');
}

// ======================
// Reset & Retry
// ======================
function resetQuiz() {
  state.currentQuestion = 0;
  state.answers = {};
  showScreen('landing');
}

// ======================
// Keyboard Navigation
// ======================
function handleKeyboardNavigation(e) {
  if (state.currentScreen !== 'wizard') return;

  const optionButtons = Array.from(elements.answerOptions.querySelectorAll('.option-btn'));
  const currentFocus = document.activeElement;
  const currentIndex = optionButtons.indexOf(currentFocus);

  // Arrow key navigation
  if (e.key === 'ArrowLeft' && currentIndex > 0) {
    e.preventDefault();
    optionButtons[currentIndex - 1].focus();
  } else if (e.key === 'ArrowRight' && currentIndex < optionButtons.length - 1) {
    e.preventDefault();
    optionButtons[currentIndex + 1].focus();
  } else if (e.key === 'ArrowUp' && currentIndex > 0) {
    e.preventDefault();
    optionButtons[currentIndex - 1].focus();
  } else if (e.key === 'ArrowDown' && currentIndex < optionButtons.length - 1) {
    e.preventDefault();
    optionButtons[currentIndex + 1].focus();
  }

  // Enter/Space to select
  if ((e.key === 'Enter' || e.key === ' ') && currentIndex !== -1) {
    e.preventDefault();
    const value = parseInt(optionButtons[currentIndex].dataset.value);
    selectAnswer(value);
  }

  // Enter on Next button
  if (e.key === 'Enter' && currentFocus === elements.nextBtn) {
    goNext();
  }
}

// ======================
// Browser History Handling
// ======================
window.addEventListener('popstate', (e) => {
  if (e.state && e.state.screen) {
    state.currentScreen = e.state.screen;
    if (e.state.screen === 'wizard' && e.state.question !== undefined) {
      state.currentQuestion = e.state.question;
      renderQuestion();
    }

    // Show appropriate screen without animation
    Object.values(screens).forEach(screen => screen.classList.remove('active'));
    screens[e.state.screen].classList.add('active');
  }
});

// ======================
// Event Listeners
// ======================
elements.startBtn.addEventListener('click', () => {
  state.currentQuestion = 0;
  state.answers = {};
  showScreen('wizard');
  renderQuestion();
});

elements.prevBtn.addEventListener('click', goPrev);

elements.nextBtn.addEventListener('click', goNext);

elements.retryBtn.addEventListener('click', resetQuiz);

// Answer option click handlers
elements.answerOptions.addEventListener('click', (e) => {
  const btn = e.target.closest('.option-btn');
  if (btn) {
    const value = parseInt(btn.dataset.value);
    selectAnswer(value);
  }
});

// Keyboard navigation
document.addEventListener('keydown', handleKeyboardNavigation);

// ======================
// Initialize
// ======================
// Check URL parameters on load
const urlParams = new URLSearchParams(window.location.search);
const initialScreen = urlParams.get('screen');
if (initialScreen && screens[initialScreen]) {
  showScreen(initialScreen);
  if (initialScreen === 'wizard') {
    const q = parseInt(urlParams.get('q')) || 1;
    state.currentQuestion = Math.max(0, Math.min(q - 1, questions.length - 1));
    renderQuestion();
  }
}
