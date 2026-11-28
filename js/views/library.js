// Экран библиотеки. Два раздела: «Просмотренные» (фильмы без папки) и «В папках» (список папок).
// Тап по папке открывает её: внутри только её фильмы и кнопка «Добавить фильмы».
// Кнопки «Назад» нет: повторный тап по «Библиотеке» в нижнем меню возвращает в корень.
import * as S from '../store.js';
import {byId} from '../catalog.js';
import {esc,posterHTML,typeName,metaText,rate} from '../ui.js';
import {icons} from '../icons.js';

let seg='seen'; // 'seen' | 'folders'
let cur=null;   // id открытой папки или null

export function mount(root){
  cur=null; // вход на вкладку всегда открывает корень библиотеки
  let mode=null,openId=null,adding=false,armed=false,alive=true,fresh=true,sheetFresh=false;
  const go=id=>{cur=id;mode=null;armed=false;fresh=true};

  root.onclick=e=>{
    const b=e.target.closest('[data-a]');
    if(!b)return;
    const a=b.dataset.a,v=b.dataset.v;
    if(a==='stay')return;
    if(a==='seg'){seg=v;mode=null;swapSeg();return}
    if(a==='folder')go(v);
    else if(a==='add'||a==='ren')mode=a;
    else if(a==='cancel')mode=null;
    else if(a==='del'){
      if(!armed){armed=true;setTimeout(()=>{armed=false;draw()},3000)}
      else{S.deleteFolder(cur);go(null)} // фильмы удалённой папки возвращаются в «Просмотренные»
    }
    else if(a==='open'){openId=v;sheetFresh=true}
    else if(a==='close')openId=null;
    else if(a==='move'){S.moveToFolder(openId,v||null);openId=null}
    else if(a==='rm'){S.removeFromLibrary(openId);openId=null}
    else if(a==='pickmode'){adding=true;sheetFresh=true}
    else if(a==='addf')S.moveToFolder(v,cur); // окно остаётся открытым, можно добавить несколько
    else if(a==='done')adding=false;
    draw();
  };
  root.onsubmit=e=>{
    e.preventDefault();
    const name=e.target.elements.name.value.trim();
    if(name){if(mode==='ren')S.renameFolder(cur,name);else go(S.addFolder(name).id)} // новая папка сразу открывается
    mode=null;draw();
  };
  draw();
  return ()=>{alive=false;root.onclick=root.onsubmit=null};

  function filmRow(x,act){
    const f=byId(x.id);
    return `<button class="row" data-a="${act}" data-v="${x.id}"><span class="pic">${posterHTML(f)}</span><span class="grow"><span class="t">${esc(f.title)}</span><span class="s">${f.year||''} · ${typeName[f.type]} · ★ ${rate(f)}</span></span></button>`;
  }
  function form(folder){
    return `<form class="addrow"><input name="name" maxlength="30" placeholder="Название папки" autocomplete="off" value="${mode==='ren'&&folder?esc(folder.name):''}"><button class="btn primary">Сохранить</button><button type="button" class="btn" data-a="cancel">Отмена</button></form>`;
  }
  // Содержимое выбранного раздела (меняется без перерисовки всей страницы)
  function segBody(){
    const fs=S.folders(),all=S.library();
    if(seg==='seen'){
      const free=all.filter(x=>!x.folderId);
      return free.length?`<div class="list">${free.map(x=>filmRow(x,'open')).join('')}</div>`:'<p class="muted">Здесь пока пусто. Свайпни фильм вправо в поиске.</p>';
    }
    return `<div class="list">${fs.map(f=>`<button class="row" data-a="folder" data-v="${f.id}">${icons.folder}<span class="grow t">${esc(f.name)}</span><span class="cnt">${all.filter(x=>x.folderId===f.id).length}</span></button>`).join('')}<button class="row add" data-a="add">+ Новая папка</button></div>${mode?form(null):''}`;
  }
  function swapSeg(){
    const sg=root.querySelector('.seg'),sb=root.querySelector('#sb');
    if(!sg||!sb)return draw();
    sg.style.setProperty('--s',seg==='folders'?1:0);
    sg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===seg));
    sb.innerHTML=segBody();
    sb.classList.remove('enter');void sb.offsetWidth;sb.classList.add('enter');
  }
  function sheet(st){
    const x=S.library().find(i=>i.id===openId),f=byId(openId);
    if(!x||!f)return '';
    const opt=(id,label)=>`<button class="row" data-a="move" data-v="${id}" aria-pressed="${(x.folderId||'')===id}"><span class="grow t">${esc(label)}</span></button>`;
    return `<div class="overlay${st}" data-a="close"><div class="sheet" data-a="stay"><h2>${esc(f.title)}</h2><p class="muted">${f.year||''} · ${typeName[f.type]} · ★ ${rate(f)}${metaText(f)?' · '+metaText(f):''}</p><h3>Папка</h3><div class="list">${opt('','Без папки')}${S.folders().map(g=>opt(g.id,g.name)).join('')}</div><button class="btn danger wide" data-a="rm">Убрать из просмотренных</button></div></div>`;
  }
  function addSheet(folder,st){
    const free=S.library().filter(x=>!x.folderId);
    return `<div class="overlay${st}" data-a="done"><div class="sheet" data-a="stay"><h2>В папку «${esc(folder.name)}»</h2><p class="muted">Фильмы из «Просмотренных». Тапни фильм, чтобы переложить его в папку.</p>${free.length?`<div class="list">${free.map(x=>filmRow(x,'addf')).join('')}</div>`:'<p class="muted">Все просмотренные фильмы уже в папках.</p>'}<button class="btn primary wide" data-a="done">Готово</button></div></div>`;
  }
  function draw(){
    if(!alive)return;
    const fs=S.folders(),all=S.library();
    const folder=fs.find(f=>f.id===cur);
    if(!folder)cur=null;
    const st=sheetFresh?'':' still';
    let body;
    if(folder){
      const items=all.filter(x=>x.folderId===cur);
      body=`<h1>${esc(folder.name)}</h1>
<button class="btn primary wide" data-a="pickmode">+ Добавить фильмы</button>
${mode?form(folder):`<div class="foldbar"><button class="btn" data-a="ren">Переименовать</button><button class="btn danger" data-a="del">${armed?'Точно удалить?':'Удалить папку'}</button></div>`}
<h3 class="sec">Фильмы · ${items.length}</h3>
${items.length?`<div class="list">${items.map(x=>filmRow(x,'open')).join('')}</div>`:'<p class="muted">В папке пока пусто. Нажми «Добавить фильмы».</p>'}`;
    }else{
      const free=all.filter(x=>!x.folderId).length;
      body=`<h1>Библиотека</h1>
<div class="seg" style="--s:${seg==='folders'?1:0}"><button data-a="seg" data-v="seen" aria-pressed="${seg==='seen'}">Просмотренные · ${free}</button><button data-a="seg" data-v="folders" aria-pressed="${seg==='folders'}">В папках · ${all.length-free}</button></div>
<div id="sb">${segBody()}</div>`;
    }
    root.innerHTML=`<div class="page${fresh?' enter':''}">${body}</div>${openId?sheet(st):''}${adding&&folder?addSheet(folder,st):''}`;
    fresh=false;sheetFresh=false; // анимации только при входе на экран и открытии окон
    const inp=root.querySelector('input[name=name]');
    if(inp)inp.focus();
  }
}
