export function bindLotSelection(){
 const panel=document.querySelector('[data-managed-collection="lotes"]');if(!panel)return;
 const bar=document.createElement('div');bar.className='lot-unified-toolbar';
 bar.innerHTML='<label><input type="checkbox" data-lot-master> Seleccionar todos los disponibles</label><div class="lot-unified-actions"></div>';
 const actions=bar.querySelector('div');
 for(const selector of ['[data-new="lotes"]','[data-add-single-lot]','[data-conciliate-open]','#managed-delete']){const button=panel.querySelector(selector);if(button)actions.append(button);}
 panel.querySelector('[data-conciliate-all]')?.closest('label').remove();panel.querySelector('[data-delete-master]')?.remove();
 for(const old of panel.querySelectorAll('.collection-toolbar'))if(!old.children.length)old.remove();
 const anchor=panel.querySelector('.collection-toolbar')||panel.querySelector('.section-line');anchor.after(bar);
 const style=document.createElement('style');style.textContent='.lot-unified-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:16px 0;flex-wrap:wrap}.lot-unified-toolbar>label{display:flex;align-items:center;gap:6px}.lot-unified-toolbar>label>input{width:18px;min-width:18px;height:18px;margin:0}.lot-unified-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.lot-unified-actions button{width:auto!important;height:auto!important;white-space:normal;min-height:30px;padding:6px 9px!important}@media(min-width:1200px){.lot-unified-actions{flex-wrap:nowrap}}';panel.append(style);
 const all=bar.querySelector('input'),boxes=()=>[...panel.querySelectorAll('[data-lot-select]')].filter(b=>!b.disabled);
 const update=()=>{const visible=boxes(),count=visible.filter(b=>b.checked).length;all.disabled=!visible.length;all.checked=!!visible.length&&count===visible.length;all.indeterminate=count>0&&!all.checked;};
 all.onchange=()=>{const checked=all.checked;for(const b of boxes())b.checked=checked;update();panel.dispatchEvent(new Event('lot-selection-change',{bubbles:true}));};
 panel.addEventListener('change',e=>{if(e.target.matches('[data-lot-select]'))update();});
 update();
}
