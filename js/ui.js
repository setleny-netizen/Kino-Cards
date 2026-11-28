// Общие мелкие помощники для экранов.
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const typeName={film:'Фильм',cartoon:'Мультфильм',series:'Сериал'};
export const metaText=f=>f.n?(f.type==='series'?`${f.n} сез.`:`${Math.floor(f.n/60)} ч ${f.n%60} мин`):'';
export const rate=f=>f.rating?f.rating.toFixed(1):'—';
export const plural=(n,[a,b,c])=>{const m=n%100,d=n%10;return m>10&&m<20?c:d===1?a:d>1&&d<5?b:c};
export const fmtTime=m=>{const h=Math.floor(m/60),r=m%60;return h?`${h} ч ${r} мин`:`${r} мин`};
const hue=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,0);
const imgTag=f=>{
  const src=f.poster||(f.kp?'':`https://picsum.photos/seed/${f.id}/540/960`);
  return src?`<img alt="" draggable="false" referrerpolicy="no-referrer" src="${esc(src)}" onerror="this.remove()">`:'';
};
// Постер: градиент + буква как запасной вариант, поверх случайная картинка 9:16.
export function posterHTML(f){
  const h=hue(f.title);
  return `<div class="poster" style="background:linear-gradient(160deg,hsl(${h},55%,36%),hsl(${(h+50)%360},60%,20%))"><div class="fb">${esc(f.title[0])}</div>${imgTag(f)}</div>`;
}
// Плавный счётчик: число «набегает» до итогового значения.
export function countUp(el,to,fmt,ms=900){
  if(!to||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const t0=performance.now();
  (function f(t){const k=Math.min((t-t0)/ms,1);el.textContent=fmt(Math.round(to*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(f)})(t0);
}
