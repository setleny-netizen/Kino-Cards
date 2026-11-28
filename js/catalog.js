// Каталог фильмов. Если рядом лежит js/config.js с ключом, данные берутся из API Кинопоиска
// (kinopoiskapiunofficial.tech). Нет ключа или ошибка — тестовый список ниже.
import * as S from './store.js';

let KP_KEY='';
try{({KP_KEY}=await import('./config.js'))}catch(e){}

const BASE='https://kinopoiskapiunofficial.tech/api';

// Тестовые данные. n: минуты (фильм/мульт) или сезоны (сериал); eps и ep — серии и минуты в серии.
const RAW=[
  ['inception','Начало',2010,8.8,'film',148],
  ['interstellar','Интерстеллар',2014,8.7,'film',169],
  ['shawshank','Побег из Шоушенка',1994,9.3,'film',142],
  ['matrix','Матрица',1999,8.7,'film',136],
  ['darkknight','Тёмный рыцарь',2008,9.0,'film',152],
  ['gump','Форрест Гамп',1994,8.8,'film',142],
  ['pulp','Криминальное чтиво',1994,8.9,'film',154],
  ['fight','Бойцовский клуб',1999,8.8,'film',139],
  ['spirited','Унесённые призраками',2001,8.6,'cartoon',125],
  ['howl','Ходячий замок',2004,8.2,'cartoon',119],
  ['lionking','Король Лев',1994,8.5,'cartoon',88],
  ['walle','ВАЛЛ·И',2008,8.4,'cartoon',98],
  ['lasso','Тед Лассо',2020,8.8,'series',3,34,45],
  ['stranger','Очень странные дела',2016,8.7,'series',5,42,60],
  ['breaking','Во все тяжкие',2008,9.5,'series',5,62,47],
  ['rick','Рик и Морти',2013,9.1,'series',7,71,22]
];
export const films=RAW.map(([id,title,year,rating,type,n,eps,ep])=>({id,title,year,rating,type,n,eps,ep}));

const mem=new Map(); // фильмы из API, загруженные за сессию
// Фильм из библиотеки берём из сохранённого снимка, чтобы он не пропадал без сети
export const byId=id=>S.film(id)||mem.get(id)||films.find(f=>f.id===id);

export function mockSearch(q=''){
  q=q.trim().toLowerCase();
  return films.filter(f=>!q||f.title.toLowerCase().includes(q));
}

async function kp(path){
  const r=await fetch(BASE+path,{headers:{'X-API-KEY':KP_KEY,'Content-Type':'application/json'}});
  if(!r.ok)throw new Error('Кинопоиск вернул ошибку '+r.status+(r.status===402?' (дневной лимит)':r.status===401?' (ключ не принят)':''));
  return r.json();
}
const mins=s=>{const m=/^(\d+):(\d+)$/.exec(s||'');return m?+m[1]*60+ +m[2]:0}; // "2:19" -> 139

// Ответ API -> наш формат фильма
function conv(x){
  const kpId=x.filmId||x.kinopoiskId;
  const genres=(x.genres||[]).map(g=>g.genre||g);
  const type=/SERIES|SHOW/.test(x.type||'')?'series':genres.includes('мультфильм')?'cartoon':'film';
  const raw=String(x.rating??x.ratingKinopoisk??'');
  const rating=raw.includes('%')?0:parseFloat(raw)||0;
  const f={id:'kp'+kpId,kp:kpId,title:x.nameRu||x.nameEn||x.nameOriginal||'',year:+x.year||0,rating,type,n:0,poster:x.posterUrl||x.posterUrlPreview||''};
  if(type==='series'){f.eps=0;f.ep=mins(x.filmLength)||40}  // минуты в серии, если API не сказал — 40
  else f.n=mins(x.filmLength);
  return f;
}

let kwPages=1;
// Поиск постранично. Пустой запрос — бесконечная лента: каждый раз случайный год, внутри года
// фильмы по убыванию числа оценок, так что приходят известные фильмы любой эпохи.
export async function search(q='',page=1){
  q=q.trim();
  if(!KP_KEY)return page>1?[]:mockSearch(q);
  let j;
  if(q){
    if(page>1&&page>kwPages)return [];
    j=await kp(`/v2.1/films/search-by-keyword?keyword=${encodeURIComponent(q)}&page=${page}`);
    kwPages=j.pagesCount||1;
  }else{
    const y=1960+Math.floor(Math.random()*(new Date().getFullYear()-1959));
    j=await kp(`/v2.2/films?order=NUM_VOTE&type=ALL&yearFrom=${y}&yearTo=${y}&page=${1+Math.floor(Math.random()*4)}`);
  }
  return (j.films||j.items||[]).map(conv).filter(f=>f.title).map(f=>{
    const old=mem.get(f.id);if(old)return old;
    mem.set(f.id,f);return f;
  });
}

// Дозагрузка длительности (фильм) или сезонов и серий (сериал). Делаем один раз на фильм.
export async function ensureDetails(f){
  if(!f.kp||f.done)return f;
  f.done=true;
  try{
    if(f.type==='series'){
      const j=await kp(`/v2.2/films/${f.kp}/seasons`);
      f.n=j.total||(j.items||[]).length;
      f.eps=(j.items||[]).reduce((s,i)=>s+(i.episodes||[]).length,0);
    }else if(!f.n){
      f.n=(await kp(`/v2.2/films/${f.kp}`)).filmLength||0;
    }
    S.updateFilm(f);
  }catch(e){f.done=false}
  return f;
}
