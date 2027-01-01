import {accordion} from './ui-accordion.js?acordeones-20270101';
// Draft fields remain in the form until the user explicitly applies them.
export function bindManualFilters({root,selector,attribute,filter,defaults,onApply,cacs=[]}){
 if(!root)return;
 const fold=accordion(root,{key:root.id||root.className,title:'Filtros · abrir o cerrar',open:true});
 const fields=()=>[...root.querySelectorAll(selector)];
 const apply=document.createElement('button');apply.type='button';apply.className='primary';apply.textContent='Aplicar filtros';apply.dataset.applyFilters='';
 const notice=document.createElement('span');notice.setAttribute('role','status');notice.style.margin='0 12px';
 const reset=root.querySelector('#clear-filters,[data-rt-clear]');
 const actions=reset?.parentElement?.classList.contains('filter-reset')?reset.parentElement:root;
 actions.append(notice,apply);
 const pending=()=>{notice.textContent='Cambios sin aplicar';};
 const refreshCacs=()=>{const zone=fields().find(e=>e.dataset[attribute]==='gerencia'),cac=fields().find(e=>e.dataset[attribute]==='cac');if(!zone||!cac)return;const all=cac.options[0]?.textContent||'Todos los CAC';cac.replaceChildren(new Option(all,''));for(const c of cacs.filter(c=>!zone.value||c.gerenciaId===zone.value))cac.add(new Option(c.name,c.id));};
 fields().forEach(el=>el.onchange=()=>{if(el.dataset[attribute]==='gerencia')refreshCacs();pending();});
 if(reset)reset.onclick=()=>{const values=defaults();for(const el of fields())el.value=values[el.dataset[attribute]]??'';refreshCacs();pending();};
 apply.onclick=()=>{for(const el of fields())filter[el.dataset[attribute]]=el.value;notice.textContent='';fold.setOpen(false);try{const result=onApply();if(result?.catch)result.catch(()=>{fold.setOpen(true);notice.textContent='No se pudieron aplicar los filtros.';});}catch(error){fold.setOpen(true);notice.textContent=error.message;}};
 root.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.matches(selector)){event.preventDefault();apply.click();}});
 return apply;
}
