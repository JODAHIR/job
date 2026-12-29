export function showPdfPreview(blob,filename){
 const modal=document.createElement('dialog');modal.className='report-pdf-preview';
 const header=document.createElement('div');header.className='section-line';
 const title=document.createElement('h2');title.textContent='Vista previa del informe PDF';
 const close=document.createElement('button');close.type='button';close.className='secondary';close.textContent='Cerrar';
 const url=URL.createObjectURL(blob),download=document.createElement('a');download.href=url;download.download=filename;download.className='primary report-pdf-download';download.textContent='Descargar PDF';
 const frame=document.createElement('iframe');frame.title='Informe PDF';frame.src=url;
 const hint=document.createElement('p');hint.textContent='Si el visor no está disponible, descargue el PDF para abrirlo en su dispositivo.';
 header.append(title,close);modal.append(header,frame,hint,download);document.body.append(modal);
 close.onclick=()=>modal.close();
 modal.addEventListener('close',()=>{modal.remove();URL.revokeObjectURL(url);},{once:true});modal.showModal();close.focus();
 return modal;
}
