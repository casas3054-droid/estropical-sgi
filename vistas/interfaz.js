// Controlador principal del frontend: navegación y coordinación de las vistas.
import { createApi } from './api.js';
import { $, $$, esc, money, date, toast, setLoading, badge, openModal, closeModal } from './componentes.js';

const state = {
  token: localStorage.getItem('estropical_token') || '',
  user: JSON.parse(localStorage.getItem('estropical_user') || 'null'),
  page: sessionStorage.getItem('estropical_active_page') || 'dashboard',
};

const api = createApi(() => state.token, () => logout(false));

const navItems=[
  ['dashboard','Inicio'],['clients','Clientes'],['services','Servicios'],['quotations','Cotizaciones'],['reservations','Reservas'],['payments','Pagos'],['recommendations','Recomendaciones'],['reports','Reportes'],['admin','Administración']
];
// Iconos del menú: los símbolos SVG están definidos en vistas/index.html.
const navIcons = {dashboard:'home',clients:'users',services:'briefcase',quotations:'file',
  reservations:'calendar',payments:'wallet',recommendations:'sparkle',reports:'chart',admin:'shield'};
const svgIcon = name => `<svg class="ui-icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

function renderNav(){
  const hidden=state.user?.rol==='CLIENTE'?new Set(['reports','admin']):new Set(state.user?.rol==='AGENTE'?['admin']:[]);
  if(hidden.has(state.page)) { state.page='dashboard'; sessionStorage.setItem('estropical_active_page','dashboard'); }
  $('#mainNav').innerHTML=navItems.filter(([id])=>!hidden.has(id)).map(([id,label])=>
    `<button type="button" class="nav-btn ${state.page===id?'active':''}" data-page="${id}" ${state.page===id?'aria-current="page"':''}>${svgIcon(navIcons[id])}<span>${label}</span></button>`).join('');
  $$('.nav-btn').forEach(b=>b.onclick=()=>navigate(b.dataset.page));
}
function setPageMeta(title,subtitle){ $('#pageTitle').textContent=title; $('#pageSubtitle').textContent=subtitle; }
function navigate(page){
  state.page=page; sessionStorage.setItem('estropical_active_page', page); renderNav(); closeMobileMenu();
  const loaders={dashboard:loadDashboard,clients:loadClients,services:loadServices,quotations:loadQuotations,reservations:loadReservations,payments:loadPayments,recommendations:loadRecommendations,reports:loadReports,admin:loadAdmin};
  (loaders[page]||loadDashboard)().catch(e=>{toast(e.message,true); $('#content').innerHTML=`<div class="page"><div class="empty">${esc(e.message)}</div></div>`;});
}
function bootApp(){
  if(!state.token||!state.user){ $('#loginView').classList.remove('hidden'); $('#appView').classList.add('hidden'); return; }
  $('#loginView').classList.add('hidden'); $('#appView').classList.remove('hidden');
  $('#userName').textContent=state.user.nombre;
  $('#userRole').textContent=state.user.rol;
  $('#userRoleTop').textContent=state.user.rol==='ADMIN'?'Administrador':state.user.rol==='AGENTE'?'Agente de viajes':'Cliente';
  $('#userAvatar').textContent=state.user.nombre?.trim().slice(0,1).toUpperCase() || 'U';
  renderNav(); navigate(state.page);
}
function logout(show=true){
  state.token='';state.user=null;localStorage.removeItem('estropical_token');localStorage.removeItem('estropical_user');
  $('#appView').classList.add('hidden');$('#loginView').classList.remove('hidden');closeMobileMenu();sessionStorage.removeItem('estropical_active_page');if(show)toast('Sesión cerrada.');
}

$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const data=await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:$('#loginEmail').value,password:$('#loginPassword').value})});
    state.token=data.token;state.user=data.user;localStorage.setItem('estropical_token',data.token);localStorage.setItem('estropical_user',JSON.stringify(data.user));
    bootApp();
  }catch(err){toast(err.message,true);}
});
$('#logoutBtn').onclick=()=>logout();
$('#modalClose').onclick=closeModal;
// Menú móvil con fondo y tecla Escape.
function closeMobileMenu(){ $('.sidebar').classList.remove('open'); $('#mobileBackdrop').classList.remove('open'); $('#menuToggle').setAttribute('aria-expanded','false'); }
$('#menuToggle').onclick=()=>{
  const expanded=!$('.sidebar').classList.contains('open');
  $('.sidebar').classList.toggle('open',expanded);
  $('#mobileBackdrop').classList.toggle('open',expanded);
  $('#menuToggle').setAttribute('aria-expanded',String(expanded));
};
$('#mobileBackdrop').onclick=closeMobileMenu;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMobileMenu();});

// Interacciones visuales: no modifican la base de datos.
const themeValue=localStorage.getItem('estropical_theme');
document.body.dataset.theme=themeValue==='dark'?'dark':'light';
function renderThemeButton(){
  const dark=document.body.dataset.theme==='dark';
  $('#themeToggle').innerHTML=svgIcon(dark?'sun':'moon');
  $('#themeToggle').setAttribute('aria-pressed',String(dark));
  $('#themeToggle').title=dark?'Activar modo claro':'Activar modo oscuro';
}
renderThemeButton();
$('#themeToggle').onclick=()=>{
  const next=document.body.dataset.theme==='dark'?'light':'dark';
  document.body.dataset.theme=next;
  localStorage.setItem('estropical_theme',next);
  renderThemeButton();
};
$('#refreshView').onclick=()=>{ if(state.user)navigate(state.page); };
$('#passwordToggle').onclick=()=>{
  const input=$('#loginPassword');
  const visible=input.type==='password';
  input.type=visible?'text':'password';
  $('#passwordToggle').setAttribute('aria-pressed',String(visible));
  $('#passwordToggle').setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña');
};
$$('[data-demo-email]').forEach(btn=>btn.onclick=()=>{
  $('#loginEmail').value=btn.dataset.demoEmail;
  $$('.demo-profile').forEach(b=>b.classList.toggle('selected',b===btn));
  $('#loginPassword').focus();
});

// Dashboard: los indicadores y las reservas proceden de la API real.
async function loadDashboard(){
  setPageMeta('Panel principal','Tu centro de control de viajes');
  setLoading();
  const d=await api('/api/dashboard');
  const isClient=state.user.rol==='CLIENTE';
  const firstName=(state.user.nombre || 'equipo').trim().split(/\s+/)[0];
  const quick=isClient
    ?[['services','Explorar servicios'],['reservations','Mis reservas'],['recommendations','Ver recomendaciones']]
    :[['clients','Gestionar clientes'],['quotations','Ver cotizaciones'],['reservations','Ver reservas']];
  const metrics=[
    ['Reservas pendientes',d.stats.reservasPendientes,'calendar','ocean'],
    ['Pagos por verificar',d.stats.pagosPorVerificar,'wallet','coral'],
    ['Clientes activos',d.stats.clientesActivos,'users','lime'],
    ['Alertas de operación',d.stats.alertas,'shield','gold']
  ];
  $('#content').innerHTML=`<div class="page">
    <section class="welcome-hero" aria-label="Bienvenida">
      <div class="hero-copy">
        <span class="hero-kicker">${svgIcon('sparkle')} TU ESPACIO ESTROPICAL</span>
        <h3>¡Bienvenido, ${esc(firstName)}! 👋</h3>
        <p>${isClient?'Tu experiencia de viaje comienza aquí. Consulta servicios, reservas y recomendaciones.':'Todo tu trabajo, en un solo lugar. Revisa la operación y continúa atendiendo a tus viajeros.'}</p>
        <div class="hero-actions">
          ${quick.map(([page,label],idx)=>`<button type="button" class="btn ${idx===0?'hero-primary':'hero-outline'}" data-quick="${page}">${esc(label)}${svgIcon('arrow')}</button>`).join('')}
        </div>
      </div>
      <div class="hero-art" aria-hidden="true"><div class="hero-orbit"></div><div class="hero-circle">${svgIcon('plane')}</div></div>
    </section>
    <div class="stats" aria-label="Indicadores operativos">
      ${metrics.map(([label,value,ico,color])=>`<section class="stat-card stat-${color}"><div class="stat-icon">${svgIcon(ico)}</div><span>${label}</span><strong>${Number(value||0).toLocaleString('es-BO')}</strong></section>`).join('')}
    </div>
    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-title-row"><h4>Reservas recientes</h4><span class="panel-hint">Información actualizada</span></div>
        ${reservationTable(d.recentReservations,false)}
      </section>
      <aside class="panel amber">
        <div class="panel-title-row"><h4>${svgIcon('sparkle')} Destinos recomendados</h4></div>
        ${d.recommendations.length
          ? `<ul class="recommend-list">${d.recommendations.map(r=>`<li>${svgIcon('pin')} ${esc(r.destino||r.nombre)} · ${esc(r.nombre)} <small>${Number(r.puntaje||0).toFixed(0)}%</small></li>`).join('')}</ul>`
          : '<div class="muted">Todavía no hay recomendaciones generadas.</div>'}
        <button type="button" class="btn secondary full" data-quick="recommendations" style="margin-top:10px">Explorar recomendaciones ${svgIcon('arrow')}</button>
      </aside>
    </div>
    <section class="dashboard-search">
      <h4>${svgIcon('search')} Búsqueda rápida</h4>
      <p>Encuentra clientes, reservas o servicios del catálogo.</p>
      <div class="search-row"><input id="globalSearch" aria-label="Buscar cliente, reserva o servicio" placeholder="Ej.: Bolivia, cliente o código de reserva…"><button class="btn primary" id="globalSearchBtn" type="button">Buscar ${svgIcon('arrow')}</button></div>
      <div id="globalResults" role="status" aria-live="polite"></div>
    </section>
    <p class="dashboard-footer">Estropical SGI · Conectado a tu servidor local</p>
  </div>`;
  $('#globalSearchBtn').onclick=()=>runGlobalSearch().catch(err=>toast(err.message,true));
  $('#globalSearch').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();runGlobalSearch().catch(err=>toast(err.message,true));}};
  $$('[data-quick]').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.quick));
}
async function runGlobalSearch(){
  const q=$('#globalSearch').value.trim(); if(!q)return;
  const d=await api(`/api/dashboard/search?q=${encodeURIComponent(q)}`);
  const rows=[...d.clients.map(x=>`Cliente: ${x.nombre} (${x.documento||'sin documento'})`),...d.services.map(x=>`Servicio: ${x.nombre} / ${x.tipo} / ${x.destino||'—'}`),...d.reservations.map(x=>`Reserva: ${x.codigo} / ${x.estado}`)];
  $('#globalResults').innerHTML=`<div class="search-results">${rows.length?rows.map(r=>`<div>${esc(r)}</div>`).join(''):'Sin resultados.'}</div>`;
}
function reservationTable(rows,actions=true){
  if(!rows.length)return '<div class="empty">No hay reservas.</div>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Código</th><th>Cliente</th><th>Estado</th><th>Pago</th>${actions?'<th>Acciones</th>':''}</tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.codigo)}</td><td>${esc(r.cliente)}</td><td>${badge(r.estado)}</td><td>${badge(r.pago||r.pago_estado)}</td>${actions?`<td>${state.user.rol!=='CLIENTE'?`<button class="btn small" data-resstatus="${r.id_reserva}">Cambiar estado</button>`:''}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}

async function loadClients(){
  setPageMeta('Clientes','Perfiles, contacto y preferencias de viaje'); setLoading();
  const rows=await api('/api/clients');
  $('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Clientes</h3><p>Información centralizada y preferencias.</p></div>${state.user.rol!=='CLIENTE'?'<button class="btn primary" id="newClient">Nuevo cliente</button>':''}</div>
    <div class="toolbar"><input id="clientSearch" placeholder="Buscar por nombre o documento"><button class="btn" id="clientSearchBtn">Buscar</button></div>
    ${clientsTable(rows)}</div>`;
  if($('#newClient'))$('#newClient').onclick=()=>clientForm();
  $('#clientSearchBtn').onclick=async()=>{const q=$('#clientSearch').value;const d=await api(`/api/clients?search=${encodeURIComponent(q)}`);$('#content .table-wrap').outerHTML=clientsTable(d);bindClientEdit(d);};
  bindClientEdit(rows);
}
function clientsTable(rows){
  if(!rows.length)return '<div class="empty">No hay clientes.</div>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Nombre</th><th>Documento</th><th>Teléfono</th><th>Email</th><th>Preferencias</th><th></th></tr></thead><tbody>${rows.map(c=>`<tr><td>${c.id_cliente}</td><td>${esc(c.nombre)}</td><td>${esc(c.documento||'—')}</td><td>${esc(c.telefono||'—')}</td><td>${esc(c.email||'—')}</td><td>${esc([c.destinos,c.actividades].filter(Boolean).join(' · ')||'—')}</td><td><button class="btn small" data-editclient="${c.id_cliente}">Editar</button></td></tr>`).join('')}</tbody></table></div>`;
}
function bindClientEdit(rows){ $$('[data-editclient]').forEach(b=>b.onclick=()=>clientForm(rows.find(x=>x.id_cliente===Number(b.dataset.editclient)))); }
function clientForm(c={}){
  openModal(c.id_cliente?'Editar cliente':'Nuevo cliente',`<form id="clientForm" class="form-grid">
    <label>Nombre<input name="nombre" required value="${esc(c.nombre||'')}"></label><label>Documento<input name="documento" value="${esc(c.documento||'')}"></label>
    <label>Género<select name="genero"><option value="">No especificado</option><option ${c.genero==='F'?'selected':''}>F</option><option ${c.genero==='M'?'selected':''}>M</option><option ${c.genero==='OTRO'?'selected':''}>OTRO</option></select></label><label>Fecha nacimiento<input type="date" name="fecha_nacimiento" value="${c.fecha_nacimiento?String(c.fecha_nacimiento).slice(0,10):''}"></label>
    <label>Teléfono<input name="telefono" value="${esc(c.telefono||'')}"></label><label>Email<input type="email" name="email" value="${esc(c.email||'')}"></label>
    <label>Presupuesto (Bs)<input type="number" step="0.01" min="0" name="presupuesto" value="${esc(c.presupuesto||'')}"></label><label>Destinos preferidos<input name="destinos" placeholder="Lima, Cusco…" value="${esc(c.destinos||'')}"></label>
    <label class="wide">Actividades preferidas<input name="actividades" placeholder="Cultura, gastronomía…" value="${esc(c.actividades||'')}"></label>
    <div class="form-actions"><button type="button" class="btn" id="cancelClient">Cancelar</button><button class="btn primary">Guardar</button></div>
  </form>`);
  $('#cancelClient').onclick=closeModal;
  $('#clientForm').onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));try{await api(c.id_cliente?`/api/clients/${c.id_cliente}`:'/api/clients',{method:c.id_cliente?'PUT':'POST',body:JSON.stringify(body)});closeModal();toast('Cliente guardado.');loadClients();}catch(err){toast(err.message,true);}};
}

async function loadServices(){
  setPageMeta('Servicios','Proveedores, vuelos, hoteles, paquetes y actividades'); setLoading();
  const [services,providers]=await Promise.all([api('/api/services'),api('/api/providers')]);
  $('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Servicios turísticos</h3><p>Catálogo centralizado y proveedores.</p></div>${state.user.rol!=='CLIENTE'?'<button class="btn primary" id="newService">Nuevo servicio</button>':''}</div>
  <div class="tabs"><button class="tab active" data-tab="services">Servicios</button><button class="tab" data-tab="providers">Proveedores</button></div><div id="serviceTab">${servicesTable(services)}</div></div>`;
  if($('#newService'))$('#newService').onclick=()=>serviceForm({},providers);
  $$('.tab').forEach(t=>t.onclick=()=>{ $$('.tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');$('#serviceTab').innerHTML=t.dataset.tab==='services'?servicesTable(services):providersTable(providers); if(t.dataset.tab==='providers'&&state.user.rol!=='CLIENTE'){$('#serviceTab').insertAdjacentHTML('afterbegin','<div class="toolbar"><span class="spacer"></span><button class="btn primary" id="newProvider">Nuevo proveedor</button></div>');$('#newProvider').onclick=()=>providerForm();bindProviderEdit(providers);} else bindServiceEdit(services,providers); });
  bindServiceEdit(services,providers);
}
function servicesTable(rows){return rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Tipo</th><th>Servicio</th><th>Proveedor</th><th>Destino</th><th>Precio base</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(s=>`<tr><td>${badge(s.tipo)}</td><td>${esc(s.nombre)}</td><td>${esc(s.proveedor)}</td><td>${esc(s.destino||'—')}</td><td>${money(s.precio_base)}</td><td>${badge(s.estado)}</td><td>${state.user.rol!=='CLIENTE'?`<button class="btn small" data-editservice="${s.id_servicio}">Editar</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No hay servicios.</div>';}
function providersTable(rows){return rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Tipo</th><th>Nombre</th><th>Contacto</th><th>Email</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td>${esc(p.tipo)}</td><td>${esc(p.nombre)}</td><td>${esc(p.contacto||'—')}</td><td>${esc(p.email||'—')}</td><td>${badge(p.estado)}</td><td>${state.user.rol!=='CLIENTE'?`<button class="btn small" data-editprovider="${p.id_proveedor}">Editar</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No hay proveedores.</div>';}
function bindServiceEdit(rows,providers){$$('[data-editservice]').forEach(b=>b.onclick=()=>serviceForm(rows.find(x=>x.id_servicio===Number(b.dataset.editservice)),providers));}
function bindProviderEdit(rows){$$('[data-editprovider]').forEach(b=>b.onclick=()=>providerForm(rows.find(x=>x.id_proveedor===Number(b.dataset.editprovider))));}
function serviceForm(s={},providers=[]){openModal(s.id_servicio?'Editar servicio':'Nuevo servicio',`<form id="serviceForm" class="form-grid"><label>Proveedor<select name="id_proveedor" required><option value="">Seleccione…</option>${providers.map(p=>`<option value="${p.id_proveedor}" ${Number(s.id_proveedor)===p.id_proveedor?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select></label><label>Tipo<select name="tipo" required>${['VUELO','HOTEL','PAQUETE','ACTIVIDAD','TRASLADO','SEGURO'].map(t=>`<option ${s.tipo===t?'selected':''}>${t}</option>`).join('')}</select></label><label class="wide">Nombre<input name="nombre" required value="${esc(s.nombre||'')}"></label><label>Destino<input name="destino" value="${esc(s.destino||'')}"></label><label>Precio base<input name="precio_base" type="number" min="0" step="0.01" required value="${esc(s.precio_base||'')}"></label><label>Fecha inicio<input name="fecha_inicio" type="datetime-local" value="${s.fecha_inicio?String(s.fecha_inicio).slice(0,16):''}"></label><label>Fecha fin<input name="fecha_fin" type="datetime-local" value="${s.fecha_fin?String(s.fecha_fin).slice(0,16):''}"></label><label class="wide">Descripción<textarea name="descripcion">${esc(s.descripcion||'')}</textarea></label>${s.id_servicio?`<label>Estado<select name="estado"><option ${s.estado==='ACTIVO'?'selected':''}>ACTIVO</option><option ${s.estado==='INACTIVO'?'selected':''}>INACTIVO</option></select></label>`:''}<div class="form-actions"><button type="button" id="cancelService" class="btn">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);$('#cancelService').onclick=closeModal;$('#serviceForm').onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));body.id_proveedor=Number(body.id_proveedor);body.precio_base=Number(body.precio_base);try{await api(s.id_servicio?`/api/services/${s.id_servicio}`:'/api/services',{method:s.id_servicio?'PUT':'POST',body:JSON.stringify(body)});closeModal();toast('Servicio guardado.');loadServices();}catch(err){toast(err.message,true);}};}
function providerForm(p={}){openModal(p.id_proveedor?'Editar proveedor':'Nuevo proveedor',`<form id="providerForm" class="form-grid"><label>Tipo<input name="tipo" required value="${esc(p.tipo||'')}"></label><label>Nombre<input name="nombre" required value="${esc(p.nombre||'')}"></label><label>Contacto<input name="contacto" value="${esc(p.contacto||'')}"></label><label>Teléfono<input name="telefono" value="${esc(p.telefono||'')}"></label><label class="wide">Email<input type="email" name="email" value="${esc(p.email||'')}"></label>${p.id_proveedor?`<label>Estado<select name="estado"><option ${p.estado==='ACTIVO'?'selected':''}>ACTIVO</option><option ${p.estado==='INACTIVO'?'selected':''}>INACTIVO</option></select></label>`:''}<div class="form-actions"><button type="button" id="cancelProvider" class="btn">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);$('#cancelProvider').onclick=closeModal;$('#providerForm').onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));try{await api(p.id_proveedor?`/api/providers/${p.id_proveedor}`:'/api/providers',{method:p.id_proveedor?'PUT':'POST',body:JSON.stringify(body)});closeModal();toast('Proveedor guardado.');loadServices();}catch(err){toast(err.message,true);}};}

async function loadQuotations(){
  setPageMeta('Cotizaciones','Propuestas, detalle de servicios e itinerarios');setLoading();
  const rows=await api('/api/quotations');
  $('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Cotizaciones</h3><p>Del requerimiento del cliente a una propuesta trazable.</p></div>${state.user.rol!=='CLIENTE'?'<button class="btn primary" id="newQuote">Nueva cotización</button>':''}</div>${quotationsTable(rows)}</div>`;
  if($('#newQuote'))$('#newQuote').onclick=quotationForm;
  $$('[data-viewquote]').forEach(b=>b.onclick=()=>viewQuotation(b.dataset.viewquote));
  $$('[data-reservequote]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Crear una reserva desde esta cotización?'))return;try{const r=await api(`/api/reservations/from-quotation/${b.dataset.reservequote}`,{method:'POST'});toast(`Reserva ${r.codigo} creada.`);loadQuotations();}catch(e){toast(e.message,true);}});
}
function quotationsTable(rows){return rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Cliente</th><th>Fecha</th><th>Items</th><th>Total</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(q=>`<tr><td>COT-${q.id_cotizacion}</td><td>${esc(q.cliente)}</td><td>${date(q.fecha)}</td><td>${q.items}</td><td>${money(q.total)}</td><td>${badge(q.estado)}</td><td><button class="btn small" data-viewquote="${q.id_cotizacion}">Ver</button> ${state.user.rol!=='CLIENTE'&&q.estado!=='RECHAZADA'?`<button class="btn small primary" data-reservequote="${q.id_cotizacion}">Reservar</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No hay cotizaciones.</div>';}
async function quotationForm(){
  const [clients,services]=await Promise.all([api('/api/clients'),api('/api/services')]);
  openModal('Nueva cotización',`<form id="quoteForm" class="form-grid"><label class="wide">Cliente<select name="id_cliente" required><option value="">Seleccione…</option>${clients.map(c=>`<option value="${c.id_cliente}">${esc(c.nombre)} — ${esc(c.documento||'')}</option>`).join('')}</select></label><div class="wide"><strong>Servicios</strong><div class="checkbox-grid">${services.filter(s=>s.estado==='ACTIVO').map(s=>`<label class="check-item"><input type="checkbox" name="service" value="${s.id_servicio}"><span><b>${esc(s.nombre)}</b><small>${esc(s.tipo)} · ${esc(s.destino||'')} · ${money(s.precio_base)}</small></span></label>`).join('')}</div></div><label>Inicio del itinerario<input type="datetime-local" name="fecha_inicio"></label><label>Fin del itinerario<input type="datetime-local" name="fecha_fin"></label><label class="wide">Detalle / notas del itinerario<textarea name="detalle_itinerario"></textarea></label><label class="wide">Observaciones<textarea name="observaciones"></textarea></label><div class="form-actions"><button type="button" id="cancelQuote" class="btn">Cancelar</button><button class="btn primary">Crear cotización</button></div></form>`);
  $('#cancelQuote').onclick=closeModal;$('#quoteForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);const ids=fd.getAll('service');if(!ids.length)return toast('Seleccione al menos un servicio.',true);const body={id_cliente:Number(fd.get('id_cliente')),items:ids.map(id=>({id_servicio:Number(id),cantidad:1})),fecha_inicio:fd.get('fecha_inicio')||null,fecha_fin:fd.get('fecha_fin')||null,detalle_itinerario:fd.get('detalle_itinerario'),observaciones:fd.get('observaciones'),estado:'ENVIADA'};try{await api('/api/quotations',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Cotización creada.');loadQuotations();}catch(err){toast(err.message,true);}};
}
async function viewQuotation(id){const q=await api(`/api/quotations/${id}`);openModal(`Cotización COT-${q.id_cotizacion}`,`<div class="section-note"><b>${esc(q.cliente)}</b> · ${badge(q.estado)} · Total ${money(q.total)}</div><div class="table-wrap"><table class="data-table"><thead><tr><th>Servicio</th><th>Tipo</th><th>Cantidad</th><th>Precio</th></tr></thead><tbody>${q.detalles.map(d=>`<tr><td>${esc(d.servicio)}</td><td>${esc(d.tipo)}</td><td>${d.cantidad}</td><td>${money(d.precio)}</td></tr>`).join('')}</tbody></table></div><p><b>Itinerario:</b> ${esc(q.itinerario?.detalle||'Sin detalle')}<br><b>Fechas:</b> ${date(q.itinerario?.fecha_inicio)} — ${date(q.itinerario?.fecha_fin)}</p>`);}

async function loadReservations(){setPageMeta('Reservas','Seguimiento de reservas e itinerarios confirmados');setLoading();const rows=await api('/api/reservations');$('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Reservas</h3><p>Código, cliente, estado y estado de pago.</p></div></div>${reservationTable(rows,true)}</div>`;$$('[data-resstatus]').forEach(b=>b.onclick=()=>reservationStatus(b.dataset.resstatus));}
function reservationStatus(id){openModal('Cambiar estado de reserva',`<form id="resStatus" class="form-grid"><label class="wide">Estado<select name="estado">${['PENDIENTE','CONFIRMADA','CANCELADA','FINALIZADA'].map(x=>`<option>${x}</option>`).join('')}</select></label><div class="form-actions"><button class="btn primary">Guardar</button></div></form>`);$('#resStatus').onsubmit=async e=>{e.preventDefault();try{await api(`/api/reservations/${id}/status`,{method:'PUT',body:JSON.stringify(Object.fromEntries(new FormData(e.target))) });closeModal();toast('Reserva actualizada.');loadReservations();}catch(err){toast(err.message,true);}};}

async function loadPayments(){setPageMeta('Pagos','Registro y verificación de estados de pago');setLoading();const [rows,reservations]=await Promise.all([api('/api/payments'),api('/api/reservations')]);$('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Pagos</h3><p>El piloto registra estados; no procesa dinero directamente.</p></div>${state.user.rol!=='CLIENTE'?'<button class="btn primary" id="newPayment">Registrar pago</button>':''}</div>${paymentsTable(rows)}</div>`;if($('#newPayment'))$('#newPayment').onclick=()=>paymentForm(reservations);$$('[data-paystatus]').forEach(b=>b.onclick=()=>paymentStatus(b.dataset.paystatus));}
function paymentsTable(rows){return rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Reserva</th><th>Cliente</th><th>Monto</th><th>Método</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td>${p.id_pago}</td><td>${esc(p.codigo)}</td><td>${esc(p.cliente)}</td><td>${money(p.monto)}</td><td>${esc(p.metodo||'—')}</td><td>${badge(p.estado)}</td><td>${date(p.fecha)}</td><td>${state.user.rol!=='CLIENTE'?`<button class="btn small" data-paystatus="${p.id_pago}">Cambiar</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No hay pagos registrados.</div>';}
function paymentForm(reservations){openModal('Registrar pago',`<form id="paymentForm" class="form-grid"><label>Reserva<select name="id_reserva" required><option value="">Seleccione…</option>${reservations.map(r=>`<option value="${r.id_reserva}">${esc(r.codigo)} — ${esc(r.cliente)}</option>`).join('')}</select></label><label>Monto<input type="number" min="0" step="0.01" name="monto" required></label><label>Método<select name="metodo"><option>TRANSFERENCIA</option><option>QR</option><option>EFECTIVO</option><option>TARJETA</option></select></label><label>Estado<select name="estado"><option>PENDIENTE</option><option>PAGADO</option><option>ANULADO</option></select></label><label class="wide">Referencia<input name="referencia"></label><div class="form-actions"><button class="btn primary">Registrar</button></div></form>`);$('#paymentForm').onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));body.id_reserva=Number(body.id_reserva);body.monto=Number(body.monto);try{await api('/api/payments',{method:'POST',body:JSON.stringify(body)});closeModal();toast('Pago registrado.');loadPayments();}catch(err){toast(err.message,true);}};}
function paymentStatus(id){openModal('Actualizar pago',`<form id="payStatus" class="form-grid"><label class="wide">Estado<select name="estado"><option>PENDIENTE</option><option>PAGADO</option><option>ANULADO</option></select></label><div class="form-actions"><button class="btn primary">Guardar</button></div></form>`);$('#payStatus').onsubmit=async e=>{e.preventDefault();try{await api(`/api/payments/${id}/status`,{method:'PUT',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});closeModal();toast('Pago actualizado.');loadPayments();}catch(err){toast(err.message,true);}};}

async function loadRecommendations(){setPageMeta('Recomendaciones','Sugerencias personalizadas según perfil y catálogo');setLoading();const clients=state.user.rol==='CLIENTE'?await api('/api/clients'):await api('/api/clients');let rows=await api(state.user.rol==='CLIENTE'?'/api/recommendations':`/api/recommendations?id_cliente=${clients[0]?.id_cliente||''}`);$('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Recomendaciones</h3><p>Motor inicial basado en contenido: destino, actividades y presupuesto.</p></div></div>${state.user.rol!=='CLIENTE'?`<div class="toolbar"><select id="recommendClient">${clients.map(c=>`<option value="${c.id_cliente}">${esc(c.nombre)}</option>`).join('')}</select><button id="generateRec" class="btn primary">Generar recomendaciones</button></div>`:''}<div id="recommendTable">${recommendTable(rows)}</div></div>`;if($('#generateRec')){$('#generateRec').onclick=async()=>{const id=$('#recommendClient').value;try{await api(`/api/recommendations/generate/${id}`,{method:'POST'});rows=await api(`/api/recommendations?id_cliente=${id}`);$('#recommendTable').innerHTML=recommendTable(rows);toast('Recomendaciones actualizadas.');}catch(e){toast(e.message,true);}};$('#recommendClient').onchange=async e=>{$('#recommendTable').innerHTML=recommendTable(await api(`/api/recommendations?id_cliente=${e.target.value}`));};}}
function recommendTable(rows){return rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Cliente</th><th>Servicio</th><th>Destino</th><th>Precio</th><th>Puntaje</th><th>Motivo</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.cliente||state.user.nombre)}</td><td>${esc(r.servicio)}</td><td>${esc(r.destino||'—')}</td><td>${money(r.precio_base)}</td><td><b>${Number(r.puntaje).toFixed(0)}%</b></td><td>${esc(r.motivo||'—')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No hay recomendaciones. En modo agente/administrador puede generarlas para un cliente.</div>';}

async function loadReports(){setPageMeta('Reportes','Indicadores consolidados para control y toma de decisiones');setLoading();const d=await api('/api/reports/summary');$('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Reportes</h3><p>Resumen operativo del piloto.</p></div><button class="btn primary" id="exportCsv">Exportar reservas CSV</button></div><div class="kpi-list">${reportBlock('Reservas',d.reservas,'cantidad')}${reportBlock('Pagos',d.pagos,'cantidad','monto')}${reportBlock('Cotizaciones',d.cotizaciones,'cantidad','total')}${reportBlock('Servicios activos',d.servicios,'cantidad')}</div></div>`;$('#exportCsv').onclick=downloadReservationsCsv;}
function reportBlock(title,rows,countKey,moneyKey){return `<section class="kpi-block"><h4>${esc(title)}</h4><div class="mini-list">${rows.map(r=>`<div class="mini-row"><span>${esc(r.estado||r.tipo)}</span><strong>${r[countKey]}${moneyKey?` · ${money(r[moneyKey])}`:''}</strong></div>`).join('')||'<span class="muted">Sin datos</span>'}</div></section>`;}
async function downloadReservationsCsv(){const res=await fetch('/api/reports/reservations.csv',{headers:{Authorization:`Bearer ${state.token}`}});if(!res.ok){toast('No se pudo exportar.',true);return;}const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='reporte_reservas.csv';a.click();URL.revokeObjectURL(url);}

async function loadAdmin(){setPageMeta('Administración','Usuarios, roles y bitácora de auditoría');setLoading();const [users,audit]=await Promise.all([api('/api/admin/users'),api('/api/admin/audit?limit=100')]);$('#content').innerHTML=`<div class="page"><div class="page-head"><div><h3>Administración</h3><p>Control de cuentas y trazabilidad.</p></div><button class="btn primary" id="newUser">Nuevo usuario</button></div><h4>Usuarios</h4>${usersTable(users)}<h4 style="margin-top:24px">Auditoría reciente</h4>${auditTable(audit)}</div>`;$('#newUser').onclick=userForm;$$('[data-userstatus]').forEach(b=>b.onclick=()=>userStatus(b.dataset.userstatus));}
function usersTable(rows){return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Alta</th><th></th></tr></thead><tbody>${rows.map(u=>`<tr><td>${esc(u.nombre)}</td><td>${esc(u.email)}</td><td>${badge(u.rol)}</td><td>${badge(u.estado)}</td><td>${date(u.created_at)}</td><td><button class="btn small" data-userstatus="${u.id_usuario}">Estado</button></td></tr>`).join('')}</tbody></table></div>`;}
function auditTable(rows){return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha</th><th>Usuario</th><th>Entidad</th><th>Acción</th><th>ID</th><th>IP</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${date(a.fecha_hora)}</td><td>${esc(a.usuario||'Sistema')}</td><td>${esc(a.entidad)}</td><td>${esc(a.accion)}</td><td>${esc(a.entidad_id||'—')}</td><td>${esc(a.ip||'—')}</td></tr>`).join('')}</tbody></table></div>`;}
function userForm(){openModal('Nuevo usuario',`<form id="userForm" class="form-grid"><label>Nombre<input name="nombre" required></label><label>Correo<input type="email" name="email" required></label><label>Rol<select name="rol"><option>AGENTE</option><option>ADMIN</option></select></label><label>Contraseña<input type="password" name="password" minlength="8" required></label><div class="form-actions"><button class="btn primary">Crear usuario</button></div></form>`);$('#userForm').onsubmit=async e=>{e.preventDefault();try{await api('/api/admin/users',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});closeModal();toast('Usuario creado.');loadAdmin();}catch(err){toast(err.message,true);}};}
function userStatus(id){openModal('Cambiar estado del usuario',`<form id="userStatus" class="form-grid"><label class="wide">Estado<select name="estado"><option>ACTIVO</option><option>INACTIVO</option><option>BLOQUEADO</option></select></label><div class="form-actions"><button class="btn primary">Guardar</button></div></form>`);$('#userStatus').onsubmit=async e=>{e.preventDefault();try{await api(`/api/admin/users/${id}/status`,{method:'PUT',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});closeModal();toast('Estado actualizado.');loadAdmin();}catch(err){toast(err.message,true);}};}

bootApp();
