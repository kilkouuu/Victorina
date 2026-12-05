// Состояние игры
const state = {
  mode: 'teams', // 'teams' | 'ffa'
  teams: [
    { name: 'Команда А', score: 0 },
    { name: 'Команда Б', score: 0 }
  ],
  activeTeamIndex: 0,
  startingTeamIndex: 0,
  passedThisTurn: false,
  questions: [],
  currentIndex: 0,
  timerSeconds: 90,
  timerInterval: null,
  timerPaused: false
};

// DOM-элементы
const screens = {
  setup: document.getElementById('setupScreen'),
  game: document.getElementById('gameScreen'),
  result: document.getElementById('resultScreen')
};

const el = {
  gameMeta: document.getElementById('gameMeta'),
  roundBadge: document.getElementById('roundBadge'),
  progressBadge: document.getElementById('progressBadge'),
  quitBtn: document.getElementById('quitBtn'),

  modeCards: document.querySelectorAll('.mode-card'),
  teamInputs: document.getElementById('teamInputs'),
  team1Name: document.getElementById('team1Name'),
  team2Name: document.getElementById('team2Name'),
  deckSizeSelect: document.getElementById('deckSizeSelect'),
  startBtn: document.getElementById('startBtn'),

  scoreboard: document.getElementById('scoreboard'),
  team1Box: document.getElementById('team1Box'),
  team2Box: document.getElementById('team2Box'),
  team1Display: document.getElementById('team1Display'),
  team2Display: document.getElementById('team2Display'),
  team1Score: document.getElementById('team1Score'),
  team2Score: document.getElementById('team2Score'),

  categoryLabel: document.getElementById('categoryLabel'),
  timerDisplay: document.getElementById('timerDisplay'),
  timerToggleBtn: document.getElementById('timerToggleBtn'),
  emojiStage: document.getElementById('emojiStage'),
  questionText: document.getElementById('questionText'),
  hintBox: document.getElementById('hintBox'),

  preAnswerActions: document.getElementById('preAnswerActions'),
  showHintBtn: document.getElementById('showHintBtn'),
  passTurnBtn: document.getElementById('passTurnBtn'),
  revealAnswerBtn: document.getElementById('revealAnswerBtn'),

  answerPanel: document.getElementById('answerPanel'),
  answerText: document.getElementById('answerText'),
  explanationText: document.getElementById('explanationText'),

  audioBox: document.getElementById('audioBox'),
  trackTitle: document.getElementById('trackTitle'),
  audioPlayer: document.getElementById('audioPlayer'),
  audioMissingHint: document.getElementById('audioMissingHint'),

  teamScoringControls: document.getElementById('teamScoringControls'),
  awardActiveBtn: document.getElementById('awardActiveBtn'),
  awardStealBtn: document.getElementById('awardStealBtn'),
  scoringButtons: document.querySelectorAll('.btn-score'),
  nextQuestionBtn: document.getElementById('nextQuestionBtn'),

  winnerHeadline: document.getElementById('winnerHeadline'),
  winnerSubline: document.getElementById('winnerSubline'),
  finalScores: document.getElementById('finalScores'),
  restartBtn: document.getElementById('restartBtn')
};

// Переключение экранов
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  el.gameMeta.hidden = name !== 'game';
}

// Выбор режима на старте
el.modeCards.forEach(card => {
  card.addEventListener('click', () => {
    el.modeCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    const radio = card.querySelector('input[type="radio"]');
    radio.checked = true;
    state.mode = radio.value;
    el.teamInputs.style.display = state.mode === 'teams' ? 'flex' : 'none';
  });
});

// Старт игры
el.startBtn.addEventListener('click', () => {
  state.teams[0].name = el.team1Name.value.trim() || 'Команда А';
  state.teams[1].name = el.team2Name.value.trim() || 'Команда Б';
  state.teams[0].score = 0;
  state.teams[1].score = 0;
  state.activeTeamIndex = 0;
  state.startingTeamIndex = 0;
  state.currentIndex = 0;

  const limit = el.deckSizeSelect.value;
  if (limit === 'all') {
    state.questions = [...QUIZ_QUESTIONS];
  } else {
    // Берём по 5 вопросов из каждого из 4 раундов
    const count = parseInt(limit, 10);
    const perRound = Math.floor(count / 4);
    state.questions = [
      ...QUIZ_QUESTIONS.slice(0, perRound),
      ...QUIZ_QUESTIONS.slice(8, 8 + perRound),
      ...QUIZ_QUESTIONS.slice(16, 16 + perRound),
      ...QUIZ_QUESTIONS.slice(24, 24 + perRound)
    ];
  }

  el.scoreboard.style.display = state.mode === 'teams' ? 'grid' : 'none';
  el.passTurnBtn.style.display = state.mode === 'teams' ? 'inline-block' : 'none';
  el.teamScoringControls.style.display = state.mode === 'teams' ? 'block' : 'none';

  el.team1Display.textContent = state.teams[0].name;
  el.team2Display.textContent = state.teams[1].name;

  showScreen('game');
  renderQuestion();
});

// Отрисовка вопроса
function renderQuestion() {
  const q = state.questions[state.currentIndex];
  state.passedThisTurn = false;

  // Останавливаем прошлое аудио
  el.audioPlayer.pause();
  el.audioPlayer.currentTime = 0;

  // Шапка и прогресс
  el.roundBadge.textContent = q.round;
  el.progressBadge.textContent = `${state.currentIndex + 1} / ${state.questions.length}`;
  el.categoryLabel.textContent = q.category;
  el.questionText.textContent = q.question;

  // Эмодзи-блок
  if (q.emoji) {
    el.emojiStage.hidden = false;
    el.emojiStage.textContent = q.emoji;
  } else {
    el.emojiStage.hidden = true;
  }

  // Подсказка
  el.hintBox.hidden = true;
  el.hintBox.textContent = q.hint ? `Подсказка: ${q.hint}` : '';
  el.showHintBtn.hidden = !q.hint;
  el.showHintBtn.disabled = false;

  // Кнопка передачи хода
  el.passTurnBtn.disabled = false;
  el.passTurnBtn.textContent = 'Передать ход соперникам';

  // Сброс панели ответа
  el.preAnswerActions.hidden = false;
  el.answerPanel.hidden = true;
  el.scoringButtons.forEach(b => b.classList.remove('picked'));

  updateScoreboardUI();
  startTimer();
}

function updateScoreboardUI() {
  el.team1Score.textContent = state.teams[0].score;
  el.team2Score.textContent = state.teams[1].score;

  el.team1Box.classList.toggle('active', state.activeTeamIndex === 0);
  el.team2Box.classList.toggle('active', state.activeTeamIndex === 1);

  const activeName = state.teams[state.activeTeamIndex].name;
  const otherName = state.teams[1 - state.activeTeamIndex].name;
  el.awardActiveBtn.textContent = `+1 балл (${activeName})`;
  el.awardStealBtn.textContent = `+1 балл (${otherName})`;
}

// Таймер
function startTimer() {
  clearInterval(state.timerInterval);
  state.timerSeconds = 90;
  state.timerPaused = false;
  el.timerToggleBtn.textContent = 'Пауза';
  updateTimerDisplay();

  state.timerInterval = setInterval(() => {
    if (!state.timerPaused && state.timerSeconds > 0) {
      state.timerSeconds--;
      updateTimerDisplay();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const mins = String(Math.floor(state.timerSeconds / 60)).padStart(2, '0');
  const secs = String(state.timerSeconds % 60).padStart(2, '0');
  el.timerDisplay.textContent = `${mins}:${secs}`;
  el.timerDisplay.style.color = state.timerSeconds <= 15 ? '#B85D3B' : '';
}

el.timerToggleBtn.addEventListener('click', () => {
  state.timerPaused = !state.timerPaused;
  el.timerToggleBtn.textContent = state.timerPaused ? 'Продолжить' : 'Пауза';
});

// Подсказка
el.showHintBtn.addEventListener('click', () => {
  el.hintBox.hidden = false;
  el.showHintBtn.disabled = true;
});

// Передать вопрос следующей команде
el.passTurnBtn.addEventListener('click', () => {
  if (state.passedThisTurn) return;
  state.passedThisTurn = true;
  state.activeTeamIndex = 1 - state.activeTeamIndex;
  el.passTurnBtn.disabled = true;
  el.passTurnBtn.textContent = 'Ход передан';
  updateScoreboardUI();
  startTimer(); // Даём второй команде свежие 90 секунд
});

// Показать ответ
el.revealAnswerBtn.addEventListener('click', () => {
  clearInterval(state.timerInterval);
  const q = state.questions[state.currentIndex];

  el.preAnswerActions.hidden = true;
  el.answerPanel.hidden = false;

  el.answerText.textContent = q.answer;
  el.explanationText.textContent = q.explanation;

  // Если есть музыкальный трек
  if (q.audioSrc) {
    el.audioBox.hidden = false;
    el.audioMissingHint.hidden = true;
    el.trackTitle.textContent = q.trackTitle || 'Аудиофрагмент';
    el.audioPlayer.src = q.audioSrc;
    el.audioPlayer.onerror = () => {
      el.audioMissingHint.hidden = false;
    };
  } else {
    el.audioBox.hidden = true;
    el.audioPlayer.removeAttribute('src');
  }

  el.nextQuestionBtn.textContent =
    state.currentIndex === state.questions.length - 1 ? 'Подвести итоги' : 'Следующий вопрос →';
});

// Начисление очков в командном режиме
let awardedThisQuestion = null;

el.scoringButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    // Откатываем предыдущий выбор, если ведущий мискликнул
    if (awardedThisQuestion === 'active') {
      state.teams[state.activeTeamIndex].score--;
    } else if (awardedThisQuestion === 'steal') {
      state.teams[1 - state.activeTeamIndex].score--;
    }

    el.scoringButtons.forEach(b => b.classList.remove('picked'));
    btn.classList.add('picked');

    const type = btn.dataset.award;
    awardedThisQuestion = type;

    if (type === 'active') {
      state.teams[state.activeTeamIndex].score++;
    } else if (type === 'steal') {
      state.teams[1 - state.activeTeamIndex].score++;
    }

    updateScoreboardUI();
  });
});

// Следующий вопрос
el.nextQuestionBtn.addEventListener('click', () => {
  awardedThisQuestion = null;

  if (state.currentIndex < state.questions.length - 1) {
    state.currentIndex++;
    // Следующий вопрос по очереди начинает другая команда
    state.startingTeamIndex = 1 - state.startingTeamIndex;
    state.activeTeamIndex = state.startingTeamIndex;
    renderQuestion();
  } else {
    finishGame();
  }
});

// Финал
function finishGame() {
  clearInterval(state.timerInterval);
  el.audioPlayer.pause();
  showScreen('result');

  if (state.mode === 'ffa') {
    el.winnerHeadline.textContent = 'Все 32 вопроса пройдены!';
    el.winnerSubline.textContent = 'Отличный повод обсудить, какой факт оказался самым неожиданным.';
    el.finalScores.innerHTML = '';
    return;
  }

  const [t1, t2] = state.teams;
  if (t1.score > t2.score) {
    el.winnerHeadline.textContent = `Побеждает «${t1.name}»!`;
    el.winnerSubline.textContent = 'Отличная логика, командная работа и вовремя взятые пасы.';
  } else if (t2.score > t1.score) {
    el.winnerHeadline.textContent = `Побеждает «${t2.name}»!`;
    el.winnerSubline.textContent = 'Отличная логика, командная работа и вовремя взятые пасы.';
  } else {
    el.winnerHeadline.textContent = 'Боевая ничья!';
    el.winnerSubline.textContent = 'Обе команды шли ноздря в ноздрю до самого финала.';
  }

  el.finalScores.innerHTML = `
    <div class="final-score-pill">
      <span>${t1.name}</span>
      <strong>${t1.score}</strong>
    </div>
    <div class="final-score-pill">
      <span>${t2.name}</span>
      <strong>${t2.score}</strong>
    </div>
  `;
}

// Выход и рестарт
el.quitBtn.addEventListener('click', () => {
  clearInterval(state.timerInterval);
  el.audioPlayer.pause();
  showScreen('setup');
});

el.restartBtn.addEventListener('click', () => {
  showScreen('setup');
});
