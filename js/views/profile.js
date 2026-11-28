// Экран профиля: имя и аватарка (из Telegram, если открыто там), статистика и сброс для тестов.
// Фильмы и мультфильмы считаем в «Фильмы». Сериал в библиотеке считаем просмотренным целиком.
import * as S from '../store.js';
import {byId,ensureDetails} from '../catalog.js';
import {esc,plural,fmtTime,countUp} from '../ui.js';

export function mount(root){
  let u={},alive=true;
  try{u=window.Telegram.WebApp.initDataUnsafe.user||{}}catch(e){}
  const name=[u.first_name,u.last_name].filter(Boolean).join(' ')||'Гость';
  draw();
  // у фильмов без длительности или серий догружаем данные и пересчитываем
  Promise.all(S.library().map(x=>byId(x.id)).filter(f=>f&&f.kp&&!f.done).map(ensureDetails)).then(()=>{if(alive)draw()});
  return ()=>{alive=false};

  function draw(){
    let filmMin=0,filmCnt=0,serMin=0,serEps=0;
    S.library().forEach(x=>{
      const f=byId(x.id);
      if(!f)return;
      if(f.type==='series'){serEps+=f.eps||0;serMin+=(f.eps||0)*(f.ep||0)}
      else{filmCnt++;filmMin+=f.n||0}
    });
    const t=m=>`<span data-m="${m}">${fmtTime(m)}</span>`;
    root.innerHTML=`<div class="page enter">
<div class="prof"><h1>${esc(name)}</h1><div class="ava"><div class="in">${esc(name[0].toUpperCase())}${u.photo_url?`<img alt="" src="${esc(u.photo_url)}" onerror="this.remove()">`:''}</div></div></div>
<div class="srow big"><span class="l">Всего просмотрено</span><span class="v">${t(filmMin+serMin)}</span></div>
<div class="srow"><span class="l">Фильмы</span><span class="v">${t(filmMin)}<small>${filmCnt} ${plural(filmCnt,['фильм','фильма','фильмов'])}</small></span></div>
<div class="srow"><span class="l">Сериалы</span><span class="v">${t(serMin)}<small>${serEps} ${plural(serEps,['серия','серии','серий'])}</small></span></div>
<h3 class="sec">Для тестов</h3>
<button class="btn danger wide" id="rst">Сбросить данные</button>
</div>`;
    root.querySelectorAll('[data-m]').forEach(el=>countUp(el,+el.dataset.m,fmtTime));

    // Сброс с подтверждением: первое нажатие просит подтвердить, второе стирает всё
    const b=root.querySelector('#rst');
    let armed=false;
    b.onclick=()=>{
      if(!armed){
        armed=true;b.textContent='Точно сбросить? Нажми ещё раз';
        setTimeout(()=>{armed=false;b.textContent='Сбросить данные'},3000);
      }else{S.reset();draw()}
    };
  }
}
