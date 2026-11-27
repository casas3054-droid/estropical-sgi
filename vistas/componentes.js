// Vista: utilidades de presentación y componentes UI.
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const esc = (v='') => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const money = v => new Intl.NumberFormat('es-BO',{style:'currency',currency:'BOB',maximumFractionDigits:2}).format(Number(v||0));
const date = v => v ? new Intl.DateTimeFormat('es-BO',{dateStyle:'medium'}).format(new Date(v)) : '—';

function toast(message, error=false){
  const el=$('#toast'); el.textContent=message; el.className=`toast show${error?' error':''}`;
  clearTimeout(window.__toast); window.__toast=setTimeout(()=>el.className='toast',3200);
}

function setLoading(text='Cargando…'){ $('#content').innerHTML=`<div class="page"><div class="empty">${esc(text)}</div></div>`; }
function badge(value){
  const v=String(value||'').toUpperCase();
  const cls=['PAGADO','CONFIRMADA','ACTIVO','ACEPTADA','FINALIZADA'].includes(v)?'ok':['PENDIENTE','ENVIADA','BORRADOR','SIN REGISTRO'].includes(v)?'warn':['CANCELADA','ANULADO','RECHAZADA','BLOQUEADO','INACTIVO'].includes(v)?'bad':'';
  return `<span class="badge ${cls}">${esc(v||'—')}</span>`;
}
function openModal(title, html){ $('#modalTitle').textContent=title; $('#modalBody').innerHTML=html; $('#modal').showModal(); }
function closeModal(){ $('#modal').close(); $('#modalBody').innerHTML=''; }

export { $, $$, esc, money, date, toast, setLoading, badge, openModal, closeModal };
