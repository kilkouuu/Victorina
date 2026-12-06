const $app=document.getElementById('app'),$sil=document.getElementById('sil');
const aud=new Audio();
const NAMES={general:"Раунд 1. Общий",team:"Раунд 2. Командный",music:"Раунд 3. Музыка"};
const done={};let teams=[],Q=[],i=0,cur="",res=[];
const shuffle=a=>{a=[...a];for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const theme=(c,ic)=>{const s=document.documentElement.style;s.setProperty('--c1',c[0]);s.setProperty('--c2',c[1]);$sil.textContent=ic};
const stop=()=>{aud.pause();aud.currentTime=0};
const mark=r=>r.ok?'<td class="y">✔ верно</td>':'<td class="n">✘ нет</td>';

function menu(){
  stop();theme(["#1b2a6b","#7b2ff7"],"❓");
  const keys=Object.keys(done);
  $app.innerHTML=`<h1>Мини-викторина</h1>
  <div class="rounds">${Object.keys(NAMES).map(k=>{const d=done[k];
   const info={general:`${QUIZ.general.length} вопросов, отвечают все`,team:"Команды отвечают по очереди",music:`${QUIZ.music.length} песен по эмодзи`}[k];
   return `<div class="card rd"><div><h2>${NAMES[k]}</h2><div class="badge">${info}${d?` · пройден: ${d.filter(x=>x.ok).length} из ${d.length}`:''}</div></div>
   <button data-r="${k}">${d?'Пройти ещё раз':'Начать'}</button></div>`}).join('')}</div>
  ${keys.length?'<div class="row"><button class="ghost" id="tot">Итоговая таблица</button></div>':''}`;
  $app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>b.dataset.r==='team'?setup():start(b.dataset.r));
  const t=document.getElementById('tot');if(t)t.onclick=total;
}

function setup(){
  theme(["#0f9b8e","#0b3d91"],"👥");
  $app.innerHTML=`<div class="card"><h2>Командный раунд</h2>
  <label>Сколько команд?
  <div class="row"><button class="ghost" data-n="2">2</button><button class="ghost" data-n="3">3</button><button class="ghost" data-n="4">4</button><button class="ghost" data-n="5">5</button><button class="ghost" data-n="6">6</button></div></label>
  <div class="names" id="names"></div><div class="row"><button class="ghost" id="back">Назад</button><button id="go" hidden>Поехали</button></div></div>`;
  document.getElementById('back').onclick=menu;
  $app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{
    const n=+b.dataset.n;
    document.getElementById('names').innerHTML=Array.from({length:n},(_,k)=>`<input value="Команда ${k+1}" aria-label="Название команды ${k+1}">`).join('');
    document.getElementById('go').hidden=false});
  document.getElementById('go').onclick=()=>{teams=[...document.querySelectorAll('#names input')].map((x,k)=>x.value.trim()||`Команда ${k+1}`);start('team')};
}

function start(r){
  cur=r;res=[];i=0;
  if(r==='general')Q=shuffle(QUIZ.general);
  else if(r==='music')Q=QUIZ.music;
  else{ // командный: поровну и по сложности
    const n=teams.length,per=Math.floor(QUIZ.team.length/n);
    const pool=shuffle(QUIZ.team).slice(0,per*n).sort((a,b)=>a.d-b.d);
    const by=teams.map(()=>[]);
    pool.forEach((q,k)=>{const p=k%(2*n);by[p<n?p:2*n-1-p].push(q)}); // «змейка»
    Q=[];for(let k=0;k<per;k++)teams.forEach((_,t)=>Q.push({...by[t][k],team:t}));
  }
  show();
}

function show(){
  const q=Q[i];if(!q)return finish();
  theme(q.c,q.i);
  const mus=cur==='music';
  $app.innerHTML=`<div class="card"><div class="meta"><span>${NAMES[cur]} · ${i+1} из ${Q.length}</span>${q.team!=null?`<span class="team">${teams[q.team]}</span>`:''}</div>
  <div class="${mus?'':'q'}">${mus?q.q:q.q}</div>${mus?`<div class="emo">${q.e}</div>`:''}
  ${q.opts?`<div class="opts">${q.opts.map((o,k)=>`<div class="opt">${'АБВГ'[k]}) ${o}</div>`).join('')}</div>`:''}
  <div id="box" class="row"><button id="rev">Показать ответ</button></div></div>`;
  document.getElementById('rev').onclick=()=>reveal(q);
}

function reveal(q){
  if(q.opts)document.querySelectorAll('.opt')[q.ok].classList.add('right');
  if(cur==='music'){aud.src='music/'+q.f;aud.play().catch(()=>{});}
  document.getElementById('box').outerHTML=`<div class="ans"><b>${q.a}</b>${q.n?`<p>${q.n}</p>`:''}${cur==='music'?`<p class="hint" id="mh">🎵 играет music/${q.f}</p>`:''}</div>
  <div class="row" id="acts"><button class="ok" data-v="1">Ответили верно</button><button class="no" data-v="0">Не ответили</button>${cur==='music'?'<button class="ghost" id="st">⏹ Стоп</button>':''}</div>`;
  if(cur==='music'){document.getElementById('st').onclick=stop;
    aud.onerror=()=>{const h=document.getElementById('mh');if(h)h.textContent=`Файл music/${q.f} не найден — положи mp3 в папку music`}}
  document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{
    res.push({q:q.q+(q.e?' '+q.e:''),ok:b.dataset.v==='1',team:q.team});
    document.getElementById('acts').innerHTML=`<button id="nx">${i+1<Q.length?'Дальше':'Результаты'}</button>${cur==='music'?'<button class="ghost" id="st2">⏹ Стоп</button>':''}`;
    document.getElementById('nx').onclick=()=>{stop();i++;show()};
    const s=document.getElementById('st2');if(s)s.onclick=stop});
}

function table(r){
  const ok=r.filter(x=>x.ok).length;
  let h=`<div class="big">${ok} из ${r.length}</div><div class="badge">ответили верно · не ответили: ${r.length-ok}</div>`;
  if(r[0]&&r[0].team!=null){
    h+=`<table><tr><th>Команда</th><th>Верно</th><th>Не ответили</th></tr>${teams.map((t,k)=>{const m=r.filter(x=>x.team===k);const g=m.filter(x=>x.ok).length;return `<tr><td>${t}</td><td class="y">${g}</td><td class="n">${m.length-g}</td></tr>`}).join('')}</table>`;
  }
  return h+`<table>${r.map((x,k)=>`<tr><td>${k+1}</td><td>${x.q}${x.team!=null?` <small>(${teams[x.team]})</small>`:''}</td>${mark(x)}</tr>`).join('')}</table>`;
}

function finish(){
  stop();done[cur]=res;theme(["#134e5e","#71b280"],"🏆");
  $app.innerHTML=`<div class="card"><h2>${NAMES[cur]}: итоги</h2>${table(res)}<div class="row"><button id="m">В меню</button></div></div>`;
  document.getElementById('m').onclick=menu;
}

function total(){
  theme(["#232526","#414345"],"🏆");
  $app.innerHTML=`<div class="card"><h2>Итоговая таблица</h2><table><tr><th>Раунд</th><th>Верно</th><th>Не ответили</th></tr>
  ${Object.keys(done).map(k=>{const g=done[k].filter(x=>x.ok).length;return `<tr><td>${NAMES[k]}</td><td class="y">${g}</td><td class="n">${done[k].length-g}</td></tr>`}).join('')}</table>
  <div class="row"><button id="m">В меню</button></div></div>`;
  document.getElementById('m').onclick=menu;
}
menu();
