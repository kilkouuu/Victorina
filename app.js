const app = document.getElementById("app");

const state = {
  mode: null,
  teams: ["Команда 1", "Команда 2"],
  scores: [0, 0],
  queue: [],
  idx: 0,
  current: 0,
  stage: 1,      // 1 — отвечает основная команда, 2 — перехват
  revealed: false
};

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function showStart() {
  app.innerHTML = `
    <section class="card">
      <h1>Викторина</h1>
      <p class="lead">Выберите режим игры</p>
      <div class="modes">
        <button class="mode" data-mode="team">
          <h2>Командный</h2>
          <p>Две команды отвечают по очереди. Если команда не знает, вопрос уходит сопернику.</p>
        </button>
        <button class="mode" data-mode="all">
          <h2>Все сразу</h2>
          <p>Без команд. Вопрос читают вслух, все отвечают вместе, ответ открывается по кнопке.</p>
        </button>
      </div>
    </section>`;
}

function showTeamSetup() {
  app.innerHTML = `
    <section class="card">
      <h1>Команды</h1>
      <p class="lead">Введите названия</p>
      <div class="team-form">
        <label>Команда 1<input id="t1" value="Команда 1"></label>
        <label>Команда 2<input id="t2" value="Команда 2"></label>
      </div>
      <p class="controls"><button class="primary" data-act="begin-team">Начать</button></p>
    </section>`;
}

function begin() {
  const pool = [
    ...QUESTIONS.map(x => ({ type: "text", ...x })),
    ...MUSIC_WORLD.map(x => ({ type: "music", round: "Музыкальный раунд: мировые хиты", ...x })),
    ...MUSIC_RU.map(x => ({ type: "music", round: "Музыкальный раунд: русские хиты 90-х", ...x }))
  ];
  state.queue = shuffle(pool);
  state.idx = 0;
  state.current = 0;
  state.stage = 1;
  state.revealed = false;
  state.scores = [0, 0];
  render();
}

function audioBlock(item) {
  if (item.audio) {
    return `<div class="audio"><audio controls preload="none" src="${item.audio}"></audio></div>`;
  }
  return `<p class="hint">Аудио не добавлено: укажите путь в поле audio в data.js</p>`;
}

function scoreBar() {
  return `<div class="scores">
    <span>${state.teams[0]}: ${state.scores[0]}</span>
    <span>${state.teams[1]}: ${state.scores[1]}</span>
  </div>`;
}

function render() {
  const item = state.queue[state.idx];
  const total = state.queue.length;

  const body = item.type === "music"
    ? `<p class="round">${item.round}</p><div class="emoji">${item.q}</div>${audioBlock(item)}`
    : `<p class="round">Вопрос</p><p class="question">${item.q}</p>`;

  let controls = "";
  if (state.mode === "all") {
    controls = state.revealed
      ? `<div class="answer">${item.a}</div><button class="primary" data-act="next">Дальше</button>`
      : `<button class="primary" data-act="reveal">Показать ответ</button>`;
  } else if (state.revealed) {
    controls = `<div class="answer">${item.a}</div><button class="primary" data-act="next">Дальше</button>`;
  } else if (state.stage === 1) {
    controls = `
      <p class="turn">Отвечает: <b>${state.teams[state.current]}</b></p>
      <div class="row">
        <button class="primary" data-act="right">Верно</button>
        <button class="ghost" data-act="wrong">Не знают</button>
      </div>`;
  } else {
    controls = `
      <p class="turn">Перехват: <b>${state.teams[1 - state.current]}</b></p>
      <div class="row">
        <button class="primary" data-act="steal">Перехват верно</button>
        <button class="ghost" data-act="nobody">Никто не знает</button>
      </div>`;
  }

  const head = `<div class="progress">
    <span>${state.idx + 1} / ${total}</span>
    ${state.mode === "team" ? scoreBar() : ""}
  </div>`;

  app.innerHTML = `<section class="card">${head}${body}<div class="controls">${controls}</div></section>`;
}

function next() {
  state.idx++;
  state.revealed = false;
  state.stage = 1;
  state.current = 1 - state.current;
  if (state.idx >= state.queue.length) return showEnd();
  render();
}

function showEnd() {
  let result = "Игра окончена";
  if (state.mode === "team") {
    const [a, b] = state.scores;
    const [t1, t2] = state.teams;
    result = a === b
      ? `Ничья: ${a} : ${b}`
      : `Победила ${a > b ? t1 : t2}: ${Math.max(a, b)} : ${Math.min(a, b)}`;
  }
  app.innerHTML = `
    <section class="card">
      <h1>Финал</h1>
      <p class="lead">${result}</p>
      <button class="primary" data-act="restart">В начало</button>
    </section>`;
}

function act(action) {
  switch (action) {
    case "reveal": state.revealed = true; break;
    case "right": state.scores[state.current]++; state.revealed = true; break;
    case "wrong": state.stage = 2; break;
    case "steal": state.scores[1 - state.current]++; state.revealed = true; break;
    case "nobody": state.revealed = true; break;
    case "next": return next();
  }
  render();
}

app.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.mode === "all") {
    state.mode = "all";
    begin();
  } else if (btn.dataset.mode === "team") {
    state.mode = "team";
    showTeamSetup();
  } else if (btn.dataset.act === "begin-team") {
    const t1 = document.getElementById("t1").value.trim() || "Команда 1";
    const t2 = document.getElementById("t2").value.trim() || "Команда 2";
    state.teams = [t1, t2];
    begin();
  } else if (btn.dataset.act === "restart") {
    showStart();
  } else if (btn.dataset.act) {
    act(btn.dataset.act);
  }
});

showStart();
