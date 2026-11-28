// Заглушка для разделов, которые ещё не сделаны.
export const stub=title=>({
  mount(root){root.innerHTML=`<div class="stub"><div><h2>${title}</h2><p>Скоро</p></div></div>`}
});
