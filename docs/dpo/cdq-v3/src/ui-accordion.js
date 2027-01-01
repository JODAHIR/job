// Presentation state only; no queries or record changes.
const states=new Map();
export function accordion(root,{key,title,open=false,heading=false}={}){
 if(!root)return null;
 const id=`${location.hash}|${key}`;
 let shell=root.parentElement;
 if(!shell?.classList.contains('ui-accordion')){
  shell=document.createElement('details');shell.className='ui-accordion';shell.dataset.accordion=key;
  shell.open=states.get(id)??open;
  const summary=document.createElement('summary');summary.textContent=title;
  root.before(shell);shell.append(summary,root);
  shell.addEventListener('toggle',()=>states.set(id,shell.open));
 }
 if(heading)root.querySelector(':scope > h2')?.remove();
 if(!document.querySelector('#ui-accordion-style')){
  const style=document.createElement('style');style.id='ui-accordion-style';
  style.textContent='.ui-accordion{margin:16px 0;border:1px solid #d9e5ea;border-radius:10px;background:white;min-width:0}.ui-accordion>summary{padding:18px 20px;cursor:pointer;font-weight:700;color:#19394a;overflow-wrap:anywhere}.ui-accordion>summary:focus-visible{outline:3px solid #008b91;outline-offset:-3px}.ui-accordion>.panel,.ui-accordion>.filters{margin:0;border:0}.ui-accordion>.rp-filters{padding:0 16px}';
  document.head.append(style);
 }
 return {setOpen(value){states.set(id,value);shell.open=value;},shell};
}
