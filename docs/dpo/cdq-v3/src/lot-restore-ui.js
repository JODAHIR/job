export function bindLotRestore({db,cloud,esc,load}){
 if(cloud?.profile?.active!==true||cloud.profile.role!=='technical')return;
 document.querySelectorAll('[data-restore-lot]').forEach(button=>button.onclick=async()=>{
 const lot=(db.deletedRecords||[]).find(l=>l.collection==='lotes'&&l.id===button.dataset.restoreLot),rem=db.remisiones.find(r=>r.id===lot?.remisionId),g=db.cacs.find(c=>c.id===rem?.cacId)?.gerenciaId;if(!lot||!g)return;
 const modal=document.querySelector('#modal');modal.innerHTML='<h2>Revisar restauración de lote</h2><p role="status">Verificando remisión, documentos y duplicados…</p><button type="button" class="secondary" data-close>Cerrar</button>';modal.querySelector('[data-close]').onclick=()=>modal.close();modal.showModal();
 try{const preview=await cloud.call('previewLotRestoration',{gerenciaId:g,id:lot.id});if(!modal.open)return;
 modal.innerHTML=`<form><h2>Restaurar lote</h2><p><strong>${esc(lot.code)}</strong></p><p>Revisión completada: remisión vigente, sin documentos vinculados y sin duplicado activo. El lote volverá a Pendiente y conservará su historial.</p><label>Motivo de restauración<textarea name="reason" required maxlength="1900"></textarea></label><p role="status" data-status></p><div class="form-actions"><button class="primary">Confirmar restauración</button><button type="button" class="secondary" data-close>Cancelar</button></div></form>`;
 let busy=false;const close=modal.querySelector('[data-close]');close.onclick=()=>modal.close();const prevent=e=>{if(busy)e.preventDefault();};modal.addEventListener('cancel',prevent);modal.addEventListener('close',()=>modal.removeEventListener('cancel',prevent),{once:true});
 modal.querySelector('form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;close.disabled=true;const submit=e.target.querySelector('button.primary');submit.disabled=true;try{await cloud.call('restoreLot',{preview,reason:new FormData(e.target).get('reason'),confirmed:true});modal.close();await load();}catch(error){modal.querySelector('[data-status]').textContent=error.message;}finally{busy=false;close.disabled=false;submit.disabled=false;}};
 }catch(error){if(modal.open)modal.querySelector('[role="status"]').textContent='No se puede restaurar: '+error.message;}
 });
}
