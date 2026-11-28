// Жест свайпа карточки. Тянем за карточкой: она едет, наклоняется и слегка поворачивается в 3D.
// Отпустили далеко или резко — улетает (onCommit), иначе пружинит назад.
// onDrag(p): p от -1 до 1 (отрицательное — влево), для штампов и следующей карточки.
// onFly(dir): карточка начала улетать. Вибро-отклик на пороге и на отпускании.
export function attachSwipe(el,{onDrag,onFly,onCommit}){
  let sx=0,sy=0,lx=0,lt=0,dx=0,dy=0,v=0,drag=false,done=false,tick=false;
  const W=()=>el.offsetWidth, TH=()=>W()*0.32;
  const place=(x,y)=>{el.style.transform=`translate(${x}px,${y*.35}px) rotate(${x/18}deg) rotateY(${x/22}deg)`};
  const buzz=()=>{
    try{window.Telegram.WebApp.HapticFeedback.impactOccurred('light')}catch(e){}
    if(navigator.vibrate)navigator.vibrate(12);
  };

  el.addEventListener('pointerdown',e=>{
    if(done)return;
    drag=true;sx=lx=e.clientX;sy=e.clientY;lt=performance.now();dx=dy=v=0;tick=false;
    el.style.transition='none';el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
    if(!drag)return;
    dx=e.clientX-sx;dy=e.clientY-sy;
    const t=performance.now();v=(e.clientX-lx)/Math.max(t-lt,1);lx=e.clientX;lt=t;
    place(dx,dy);onDrag&&onDrag(dx/TH());
    const over=Math.abs(dx)>TH();
    if(over!==tick){tick=over;if(over)buzz()}
  });
  const end=()=>{
    if(!drag)return;drag=false;
    const far=Math.abs(dx)>TH(), flick=Math.abs(v)>0.6&&Math.abs(dx)>20;
    far||flick?fly(Math.sign(dx)):back();
  };
  el.addEventListener('pointerup',end);
  el.addEventListener('pointercancel',end);

  function fly(dir){
    if(done)return;done=true;
    if(!tick)buzz();
    el.style.transition='transform .32s cubic-bezier(.3,.7,.4,1),opacity .32s';
    el.style.transform=`translate(${dir*W()*1.6}px,${dy*.35-40}px) rotate(${dir*28}deg)`;
    el.style.opacity='0';
    onDrag&&onDrag(dir);onFly&&onFly(dir);
    setTimeout(()=>onCommit(dir),320);
  }
  function back(){
    el.style.transition='transform .45s cubic-bezier(.2,1.3,.4,1)';
    place(0,0);onDrag&&onDrag(0);
  }
  return {fling:fly};
}
