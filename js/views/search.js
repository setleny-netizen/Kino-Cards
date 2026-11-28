// Экран поиска: строка сверху, колода карточек по центру.
// Свайп вправо («Просмотрено») открывает выбор папки, влево — пропустить.
// Колода бесконечная: когда карточек остаётся мало, подгружается следующая порция.
import * as S from '../store.js';
import {search as find,mockSearch,ensureDetails} from '../catalog.js';
import {esc,posterHTML,metaText,rate} from '../ui.js';
import {attachSwipe} from '../swipe.js';
import {icons} from '../icons.js';

// Колоду и запрос помним, пока открыта страница (экономим лимит API)
let query='',deck=null,note='',page=1,exhausted=false;

// Фейерверк искр в центре колоды при свайпе вправо
function burst(box){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const r=box.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=['var(--accent)','var(--yes)','#ff3d81','#7a5cff'];
  for(let i=0;i<20;i++){
    const p=document.createElement('i');
    p.className='spark';p.style.left=cx+'px';p.style.top=cy+'px';p.style.background=cols[i%4];
    document.body.append(p);
    const a=Math.PI*2*i/20+Math.random()*.4,d=90+Math.random()*130;
    p.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(0)`,opacity:0}],{duration:650+Math.random()*250,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>p.remove();
  }
}

const metaHTML=f=>`<span>★ ${rate(f)}</span>${metaText(f)?`<span>${metaText(f)}</span>`:''}`;
const LOADING='<div class="stub"><div><p>Загружаю…</p></div></div>';

function filmCard(f){
  const el=document.createElement('article');
  el.className='film';
  el.innerHTML=`${posterHTML(f)}<div class="stamp yes">Просмотрено</div><div class="stamp no">Пропустить</div><div class="info"><h2>${esc(f.title)}</h2><p>${f.year||''}</p><div class="meta">${metaHTML(f)}</div></div>`;
  return el;
}

export function mount(root){
  let swipe=null,pending=null,alive=true,token=0,loading=false; // pending — фильм, ждущий выбора папки
  root.innerHTML=`<form class="searchbar"><input type="search" name="q" placeholder="Название фильма" value="${esc(query)}" aria-label="Поиск" autocomplete="off"><button class="iconbtn" aria-label="Найти">${icons.search}</button></form><p class="note"></p><div class="stage"><div class="deck"></div></div>`;
  const box=root.querySelector('.deck'),noteEl=root.querySelector('.note');

  root.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    query=e.target.elements.q.value;
    load();
    e.target.elements.q.blur();
  };
  // Выбор папки. «Пропустить» или тап мимо окна — фильм попадает в «Просмотренные» без папки.
  root.onclick=e=>{
    const b=e.target.closest('[data-a]');
    if(!b||!pending||b.dataset.a==='stay')return;
    S.addToLibrary(pending.id,pending);
    if(b.dataset.a==='pick'&&b.dataset.v)S.moveToFolder(pending.id,b.dataset.v);
    pending=null;
    root.querySelector('#picker').remove();
  };
  function openPicker(f){
    pending=f;
    const el=document.createElement('div');
    el.className='overlay';el.id='picker';el.dataset.a='close';
    el.innerHTML=`<div class="sheet" data-a="stay"><h2>${esc(f.title)}</h2><p class="muted">Выбери папку или пропусти: фильм попадёт в «Просмотренные».</p><div class="list">${S.folders().map(g=>`<button class="row" data-a="pick" data-v="${g.id}">${icons.folder}<span class="grow t">${esc(g.name)}</span></button>`).join('')}</div><form class="newf"><input name="name" maxlength="30" placeholder="Новая папка" autocomplete="off"><button class="btn primary">Создать</button></form><button class="btn wide" data-a="pick" data-v="">Пропустить</button></div>`;
    el.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const name=e.target.elements.name.value.trim();
      if(!name)return;
      const g=S.addFolder(name);
      S.addToLibrary(f.id,f);S.moveToFolder(f.id,g.id);
      pending=null;el.remove();
    };
    root.append(el);
  }
  // Стрелки на клавиатуре, чтобы удобно проверять на компьютере
  const onKey=e=>{
    if(e.target.tagName==='INPUT'||!swipe||pending)return;
    if(e.key==='ArrowRight')swipe.fling(1);
    if(e.key==='ArrowLeft')swipe.fling(-1);
  };
  document.addEventListener('keydown',onKey);
  if(deck){deck=deck.filter(f=>!S.inLibrary(f.id));noteEl.textContent=note;draw()}else load();
  return ()=>{
    document.removeEventListener('keydown',onKey);
    alive=false;root.onclick=null;
    if(pending)S.addToLibrary(pending.id,pending);
  };

  // Одна порция фильмов: только новые, не из библиотеки и без дублей
  async function pull(){
    let list;
    try{list=await find(query,page++)}
    catch(e){note=(e.message||'Нет связи')+'. Показаны тестовые фильмы.';exhausted=true;list=mockSearch(query)}
    if(!list.length)exhausted=true;
    const seen=new Set(deck.map(f=>f.id));
    return list.filter(f=>!S.inLibrary(f.id)&&!seen.has(f.id));
  }
  async function load(){
    box.innerHTML=LOADING;
    const seq=++token;
    page=1;exhausted=false;note='';deck=[];loading=false;
    const d=await pull();
    if(seq!==token)return;
    if(!alive){deck=null;return}
    d.sort((a,b)=>S.skippedAt(a.id)-S.skippedAt(b.id));
    deck=d;noteEl.textContent=note;draw();
  }
  async function topUp(){
    if(loading||exhausted)return;
    loading=true;
    const seq=token,before=deck.length;
    let added=false;
    for(let i=0;i<3&&!exhausted;i++){
      const d=await pull();
      if(!alive||seq!==token){loading=false;return}
      if(d.length){deck.push(...d);added=true;break}
    }
    if(!added)exhausted=true;
    loading=false;
    noteEl.textContent=note;
    if(before<2)draw(); // колода была пустой или с одной карточкой — обновим экран
  }

  function draw(){
    box.innerHTML='';swipe=null;
    if(deck.length<=4)topUp();
    if(!deck.length){
      box.innerHTML=loading?LOADING:`<div class="stub"><div><h2>${query?'Ничего не найдено':'Фильмы закончились'}</h2><p>${query?'Попробуй другое название.':'Загляни в библиотеку или измени запрос.'}</p></div></div>`;
      return;
    }
    let next=null;
    if(deck[1]){next=filmCard(deck[1]);next.classList.add('next');box.append(next)}
    const top=filmCard(deck[0]);
    box.append(top);
    // длительность и серии догружаются для верхней и следующей карточки
    [[deck[0],top],[deck[1],next]].forEach(([f,el])=>{if(f&&el)ensureDetails(f).then(()=>{if(el.isConnected)el.querySelector('.meta').innerHTML=metaHTML(f)})});
    const yes=top.querySelector('.yes'),no=top.querySelector('.no');
    swipe=attachSwipe(top,{
      onFly(dir){if(dir>0)burst(box)},
      onDrag(p){
        const c=Math.min(Math.abs(p),1);
        yes.style.opacity=p>0?c:0;
        no.style.opacity=p<0?c:0;
        if(next)next.style.transform=`scale(${.94+.06*c}) translateY(${10-10*c}px)`;
      },
      onCommit(dir){
        const f=deck.shift();
        if(dir>0)openPicker(f);             // вправо: спросить папку
        else{S.skip(f.id);deck.push(f)}     // влево: в конец очереди
        draw();
      }
    });
  }
}
