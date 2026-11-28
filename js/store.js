// Хранилище: всё лежит в localStorage одним объектом.
// library: [{id, folderId|null, at}], folders: [{id, name}], skipped: {filmId: время пропуска}
const KEY='kinodnevnik:v2';
let s={library:[],folders:[],skipped:{},films:{}}; // films: снимки фильмов из библиотеки
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&Array.isArray(r.library))s={...s,...r}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);

export const library=()=>s.library;
export const folders=()=>s.folders;
export const inLibrary=id=>s.library.some(x=>x.id===id);
export function addToLibrary(id,film){if(!inLibrary(id)){s.library.unshift({id,folderId:null,at:Date.now()});delete s.skipped[id];if(film)s.films[id]=film;save()}}
export function removeFromLibrary(id){s.library=s.library.filter(x=>x.id!==id);delete s.films[id];save()}
export function moveToFolder(id,folderId){const x=s.library.find(i=>i.id===id);if(x){x.folderId=folderId;save()}}
export function addFolder(name){const f={id:uid(),name};s.folders.push(f);save();return f}
export function renameFolder(id,name){const f=s.folders.find(x=>x.id===id);if(f){f.name=name;save()}}
export function deleteFolder(id){s.folders=s.folders.filter(f=>f.id!==id);s.library.forEach(x=>{if(x.folderId===id)x.folderId=null});save()}
// Пропуск не добавляет в чёрный список: фильм просто уходит в конец очереди.
export function skip(id){s.skipped[id]=Date.now();save()}
export const skippedAt=id=>s.skipped[id]||0;
export function reset(){s={library:[],folders:[],skipped:{},films:{}};save()}
export const film=id=>s.films[id];
export function updateFilm(f){if(s.films[f.id]){s.films[f.id]=f;save()}}
