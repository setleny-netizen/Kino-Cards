// Точка входа: меню и переключение экранов по #хэшу (#search, #library ...).
import {icons} from './icons.js';
import {stub} from './views/stub.js';
import * as search from './views/search.js';
import * as library from './views/library.js';
import * as profile from './views/profile.js';

// Telegram Mini App: раскрыть на весь экран, не закрываться от свайпа вниз
try{
  const tg=window.Telegram&&window.Telegram.WebApp;
  if(tg){
    tg.ready();tg.expand();
    if(tg.disableVerticalSwipes)tg.disableVerticalSwipes();
  }
}catch(e){}

// [хэш, подпись, иконка, экран]. Порядок = порядок в меню.
const tabs=[
  ['random','Случайный',icons.random,stub('Случайный фильм')],
  ['search','Поиск',icons.search,search],
  ['library','Библиотека',icons.library,library],
  ['profile','Профиль',icons.profile,profile]
];
const root=document.getElementById('view'), nav=document.getElementById('tabs');
nav.innerHTML='<span class="pill"></span>'+tabs.map(t=>`<a class="tab" href="#${t[0]}" aria-label="${t[1]}">${t[2]}</a>`).join('');

let cleanup=null;
function go(){
  const t=tabs.find(x=>x[0]===location.hash.slice(1))||tabs[1]; // по умолчанию — Поиск
  if(cleanup){cleanup();try{window.Telegram.WebApp.HapticFeedback.selectionChanged()}catch(e){}}
  root.innerHTML='';
  cleanup=t[3].mount(root)||null;
  nav.style.setProperty('--i',tabs.indexOf(t)); // двигает подсветку под активную иконку
  nav.querySelectorAll('.tab').forEach((a,i)=>{
    if(tabs[i]===t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
}
addEventListener('hashchange',go);
// Тап по уже открытой вкладке перезапускает экран (например, выходит из папки в библиотеке)
nav.addEventListener('click',e=>{const a=e.target.closest('.tab');if(a&&a.hasAttribute('aria-current')){e.preventDefault();go()}});
go();
