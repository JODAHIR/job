const baselines=new WeakMap();
const snapshot=form=>JSON.stringify([...form.querySelectorAll('input,textarea,select')].map(el=>[el.name,el.type==='file'?[...el.files].map(f=>f.name):['checkbox','radio'].includes(el.type)?el.checked:el.value]));
export function markFormClean(form){if(form)baselines.set(form,snapshot(form));}
export function formsHaveChanges(root=document){return [...root.querySelectorAll('.content form')].some(form=>baselines.has(form)&&baselines.get(form)!==snapshot(form));}
export function markContentClean(root=document){root.querySelectorAll('.content form').forEach(markFormClean);}
