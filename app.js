const $app=document.getElementById('app'),bgs=[...document.querySelectorAll('.bg')];
const NAMES={general:"Раунд 1. Общий",team:"Раунд 2. Командный"};
const done={};let teams=[],Q=[],i=0,cur="",res=[],bi=0;
const shuffle=a=>{a=[...a];for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};

// плавная смена цвета фона и силуэтов (горы / город / достопримечательности)
function theme(c,s){
  bi^=1;bgs[bi].style.background=`linear-gradient(135deg,${c[0]},${c[1]})`;
  bgs[bi].classList.add('on');bgs[bi^1].classList.remove('on');document.body.dataset.s=s;
}
const score=k=>res.filter(x=>x.team===k&&x.ok).length;

function menu(){
  theme(["#1b2a6b","#7b2ff7"],1);
  const info={general:`${QUIZ.general.length} вопросов, отвечают все`,team:"команды отвечают по очереди"};
  $app.innerHTML=`<div><h1>Мини-викторина</h1><p class="sub">Два раунда: сначала все вместе, потом по командам.</p></div>
  ${Object.keys(NAMES).map(k=>{const d=done[k];
    return `<div class="card"><div class="rd"><div><h2>${NAMES[k]}</h2><div class="badge">${info[k]}${d?` · итог: ${d.filter(x=>x.ok).length} из ${d.length}`:''}</div></div>
    <button data-r="${k}">${d?'Пройти ещё раз':'Начать'}</button></div></div>`}).join('')}
  ${Object.keys(done).length?'<div class="row"><button class="ghost" id="tot">Итоговая таблица</button></div>':''}`;
  $app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>b.dataset.r==='team'?setup():start('general'));
  const t=document.getElementById('tot');if(t)t.onclick=total;
}

function setup(){
  theme(["#0f9b8e","#0b3d91"],0);
  $app.innerHTML=`<div class="card"><h2>Командный раунд</h2><p class="sub">Сколько команд играет?</p>
  <div class="row" style="margin-top:6px">${[2,3,4,5,6].map(n=>`<button class="ghost" data-n="${n}">${n}</button>`).join('')}</div>
  <div class="names" id="names"></div>
  <div class="row"><button class="ghost" id="back">Назад</button><button id="go" hidden>Поехали</button></div></div>`;
  document.getElementById('back').onclick=menu;
  $app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{
    document.getElementById('names').innerHTML=Array.from({length:+b.dataset.n},(_,k)=>`<input value="Команда ${k+1}" aria-label="Название команды ${k+1}">`).join('');
    document.getElementById('go').hidden=false});
  document.getElementById('go').onclick=()=>{teams=[...document.querySelectorAll('#names input')].map((x,k)=>x.value.trim()||`Команда ${k+1}`);start('team')};
}

function start(r){
  cur=r;res=[];i=0;
  if(r==='general')Q=shuffle(QUIZ.general);
  else{ // поровну и по сложности: сортируем по d и раздаём «змейкой»
    const n=teams.length,per=Math.floor(QUIZ.team.length/n);
    const pool=shuffle(QUIZ.team).slice(0,per*n).sort((a,b)=>a.d-b.d);
    const by=teams.map(()=>[]);
    pool.forEach((q,k)=>{const p=k%(2*n);by[p<n?p:2*n-1-p].push(q)});
    Q=[];for(let k=0;k<per;k++)teams.forEach((_,t)=>Q.push({...by[t][k],team:t}));
  }
  show();
}

function show(){
  const q=Q[i];if(!q)return finish();
  theme(q.c,i%3);
  const t=cur==='team';
  $app.innerHTML=`<div class="card"><div class="top"><span>${NAMES[cur]} · ${i+1} из ${Q.length}</span>
    ${t?`<div class="chips">${teams.map((n,k)=>`<span class="chip${k===q.team?' now':''}">${n}: ${score(k)}</span>`).join('')}</div>`:''}</div>
  <div class="bar"><i style="width:${i/Q.length*100}%"></i></div>
  ${t?`<div class="badge">Отвечает: <b>${teams[q.team]}</b></div>`:''}
  <div class="q">${q.q}</div>
  ${q.opts?`<div class="opts">${q.opts.map((o,k)=>`<div class="opt">${'АБВГ'[k]}) ${o}</div>`).join('')}</div>`:''}
  <div id="box" class="row"><button id="rev">Показать ответ</button></div></div>`;
  document.getElementById('rev').onclick=()=>reveal(q);
}

function reveal(q){
  if(q.opts)document.querySelectorAll('.opt')[q.ok].classList.add('right');
  document.getElementById('box').outerHTML=`<div class="ans"><b>${q.a}</b>${q.n?`<p>${q.n}</p>`:''}</div>
  <div class="row" id="acts"><button class="ok" data-v="1">Ответили верно</button><button class="no" data-v="0">Не ответили</button></div>`;
  document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{
    res.push({q:q.q,ok:b.dataset.v==='1',team:q.team});
    document.getElementById('acts').innerHTML=`<button id="nx">${i+1<Q.length?'Дальше':'Результаты'}</button>`;
    document.getElementById('nx').onclick=()=>{i++;show()};
  });
}

function table(r){
  const ok=r.filter(x=>x.ok).length;
  let h=`<div class="big">${ok} из ${r.length}</div><div class="badge">ответили верно · не ответили: ${r.length-ok}</div>`;
  if(r[0]&&r[0].team!=null)
    h+=`<table><tr><th>Команда</th><th>Верно</th><th>Не ответили</th></tr>${teams.map((t,k)=>{const m=r.filter(x=>x.team===k),g=m.filter(x=>x.ok).length;return `<tr><td>${t}</td><td class="y">${g}</td><td class="n">${m.length-g}</td></tr>`}).join('')}</table>`;
  return h+`<table>${r.map((x,k)=>`<tr><td>${k+1}</td><td>${x.q}${x.team!=null?` <small>(${teams[x.team]})</small>`:''}</td>${x.ok?'<td class="y">✔ верно</td>':'<td class="n">✘ нет</td>'}</tr>`).join('')}</table>`;
}

function finish(){
  done[cur]=res;theme(["#134e5e","#71b280"],1);
  $app.innerHTML=`<div class="card"><h2>${NAMES[cur]}: итоги</h2>${table(res)}<div class="row"><button id="m">В меню</button></div></div>`;
  document.getElementById('m').onclick=menu;
}

function total(){
  theme(["#232526","#414345"],2);
  $app.innerHTML=`<div class="card"><h2>Итоговая таблица</h2><table><tr><th>Раунд</th><th>Верно</th><th>Не ответили</th></tr>
  ${Object.keys(done).map(k=>{const g=done[k].filter(x=>x.ok).length;return `<tr><td>${NAMES[k]}</td><td class="y">${g}</td><td class="n">${done[k].length-g}</td></tr>`}).join('')}</table>
  <div class="row"><button id="m">В меню</button></div></div>`;
  document.getElementById('m').onclick=menu;
}
menu();
