// =====================================================================
// DATA
// =====================================================================
const MUNICIPIOS_CAMPUS = {
  "Colima": [
    "Rectoría General",
    "Facultad de Ingeniería Civil",
    "Facultad de Ciencias",
    "Facultad de Medicina",
    "Facultad de Derecho",
    "Facultad de Economía",
    "Facultad de Ciencias Políticas y Sociales",
    "Facultad de Pedagogía",
    "Facultad de Trabajo Social",
    "Facultad de Letras y Comunicación",
    "Facultad de Arquitectura y Diseño",
    "Facultad de Contabilidad y Administración",
    "Facultad de Enfermería",
    "Facultad de Nutrición",
    "Facultad de Psicología",
    "Facultad de Telemática",
    "CGTI – Coordinación General de Tecnologías de Información",
    "Dirección General de Servicios Telemáticos",
    "Preparatoria No. 1",
    "Preparatoria No. 3",
    "Preparatoria No. 7"
  ],
  "Manzanillo": [
    "Facultad de Ciencias Marinas",
    "Facultad de Comercio Exterior",
    "Facultad de Turismo",
    "Preparatoria No. 2",
    "Preparatoria No. 11"
  ],
  "Tecomán": [
    "Facultad de Telemática",
    "Facultad de Ciencias Agropecuarias",
    "Facultad de Medicina Veterinaria y Zootecnia",
    "Preparatoria No. 5",
    "Centro de Estudios Tecomán"
  ],
  "Villa de Álvarez": [
    "Facultad de Ingeniería Mecánica y Eléctrica",
    "Facultad de Ciencias de la Educación",
    "Preparatoria No. 4",
    "Preparatoria No. 6",
    "Centro Universitario Villa de Álvarez"
  ],
  "Coquimatlán": [
    "Preparatoria No. 8",
    "Centro Universitario Coquimatlán"
  ],
  "Cuauhtémoc": [
    "Preparatoria No. 9",
    "Centro Universitario Cuauhtémoc"
  ],
  "Armería": [
    "Preparatoria No. 10",
    "Centro Universitario Armería"
  ],
  "Comala": [
    "Preparatoria No. 12",
    "Centro Universitario Comala"
  ],
  "Ixtlahuacán": [
    "Centro Universitario Ixtlahuacán"
  ],
  "Minatitlán": [
    "Centro Universitario Minatitlán"
  ]
};

// =====================================================================
// API HELPERS
// =====================================================================
let currentUser = null;
let selectedRole = 'user';
let currentAdminRequest = null;
let previousView = null;
let requestsCache = [];

async function apiFetch(path, options = {}) {
  const opts = Object.assign({ credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, options);
  let res;
  try {
    res = await fetch('api/' + path, opts);
  } catch (err) {
    throw new Error('No se pudo conectar con el servidor. Verifica que Apache y MySQL estén activos.');
  }
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (!res.ok) throw new Error((data && data.error) || 'Error del servidor.');
  return data;
}

async function loadRequests() {
  requestsCache = await apiFetch('solicitudes.php');
  return requestsCache;
}

function getRequests() { return requestsCache; }

function findRequest(id) {
  return requestsCache.find(r => String(r.id) === String(id));
}

// =====================================================================
// INIT
// =====================================================================
document.addEventListener('DOMContentLoaded', async () => {
  populateMunicipioSelects();
  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
  await restoreSession();
});

async function restoreSession() {
  try {
    const data = await apiFetch('auth.php?action=me');
    if (data && data.user) {
      currentUser = data.user;
      if (currentUser.role === 'admin') await showAdminDashboard();
      else await showUserDashboard();
    }
  } catch (err) {
    // Sin sesión activa
  }
}

function populateMunicipioSelects() {
  const selects = ['reg-municipio', 'filter-municipio'];
  selects.forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    Object.keys(MUNICIPIOS_CAMPUS).forEach(m => {
      const opt = document.createElement('option');
      opt.value = m; opt.textContent = m;
      sel.appendChild(opt);
    });
  });
}

function onMunicipioChange(municipioId, campusId) {
  const mun = document.getElementById(municipioId).value;
  const campusSel = document.getElementById(campusId);
  campusSel.innerHTML = '';
  campusSel.disabled = !mun;
  if (!mun) { campusSel.innerHTML = '<option value="">Selecciona municipio primero</option>'; return; }
  campusSel.innerHTML = '<option value="">Seleccionar plantel...</option>';
  (MUNICIPIOS_CAMPUS[mun] || []).forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    campusSel.appendChild(opt);
  });
}

// =====================================================================
// AUTH
// =====================================================================
function switchAuthTab(tab) {
  document.getElementById('auth-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('auth-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  clearErrors();
}

function selectRole(role) {
  selectedRole = role;
  document.getElementById('role-user').classList.toggle('selected', role === 'user');
  document.getElementById('role-admin').classList.toggle('selected', role === 'admin');
}

function clearErrors() {
  ['login-error','reg-error','nr-error'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  document.getElementById('login-error-msg').textContent = msg;
  el.classList.remove('hidden');
}
function showRegError(msg) {
  const el = document.getElementById('reg-error');
  document.getElementById('reg-error-msg').textContent = msg;
  el.classList.remove('hidden');
}

async function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  clearErrors();

  if (!email || !pass) { showLoginError('Por favor ingresa tu correo y contraseña.'); return; }

  try {
    const data = await apiFetch('auth.php?action=login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass, role: selectedRole })
    });
    currentUser = data.user;
    if (currentUser.role === 'admin') await showAdminDashboard();
    else await showUserDashboard();
  } catch (err) {
    showLoginError(err.message);
  }
}

async function handleRegister() {
  clearErrors();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass = document.getElementById('reg-pass').value;
  const mun = document.getElementById('reg-municipio').value;
  const campus = document.getElementById('reg-campus').value;

  if (!name) { showRegError('El nombre es obligatorio.'); return; }
  if (!email || !email.includes('@')) { showRegError('Ingresa un correo electrónico válido.'); return; }
  if (!pass || pass.length < 6) { showRegError('La contraseña debe tener al menos 6 caracteres.'); return; }
  if (!mun) { showRegError('Selecciona tu municipio.'); return; }
  if (!campus) { showRegError('Selecciona tu plantel o dependencia.'); return; }

  try {
    const data = await apiFetch('auth.php?action=register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password: pass, municipality: mun, campus })
    });
    currentUser = data.user;
    showToast('success', '✅ Cuenta creada exitosamente. ¡Bienvenido!');
    await showUserDashboard();
  } catch (err) {
    showRegError(err.message);
  }
}

async function logout() {
  try { await apiFetch('auth.php?action=logout', { method: 'POST', body: '{}' }); } catch (err) { /* ignorar */ }
  currentUser = null;
  requestsCache = [];
  showView('view-auth');
  document.getElementById('login-email').value = '';
  document.getElementById('login-pass').value = '';
  clearErrors();
}

// =====================================================================
// VIEW MANAGEMENT
// =====================================================================
function showView(viewId) {
  ['view-auth','view-user','view-admin','view-print'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === 'view-print') el.style.display = id === viewId ? 'block' : 'none';
      else el.classList.toggle('hidden', id !== viewId);
    }
  });
}

async function showUserDashboard() {
  showView('view-user');
  document.getElementById('user-header-name').textContent = currentUser.name;
  document.getElementById('user-header-campus').textContent = currentUser.campus;
  document.getElementById('user-welcome-name').textContent = currentUser.name.split(' ')[0];
  document.getElementById('user-avatar-initials').textContent = currentUser.name.charAt(0).toUpperCase();
  await renderUserRequests();
}

async function showAdminDashboard() {
  showView('view-admin');
  populateAdminFilters();
  try { await loadRequests(); } catch (err) { showToast('error', err.message); }
  renderAdminStats();
  renderAdminRequests();
}

// =====================================================================
// USER REQUESTS
// =====================================================================
async function renderUserRequests() {
  try { await loadRequests(); } catch (err) { showToast('error', err.message); }
  const reqs = getRequests().filter(r => String(r.userId) === String(currentUser.id));
  const tbody = document.getElementById('user-requests-tbody');
  const count = document.getElementById('user-req-count');
  count.textContent = reqs.length + ' solicitud' + (reqs.length !== 1 ? 'es' : '');
  if (reqs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">📭</div><h3>Sin solicitudes</h3><p>Aún no has enviado ninguna solicitud de diagnóstico. ¡Haz clic en "Nueva Solicitud" para empezar!</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = reqs.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).map(r => `
    <tr onclick="openUserDetail('${r.id}')">
      <td><span style="font-weight:700;color:var(--blue);font-size:0.8rem;">${r.folio}</span></td>
      <td>${r.tipoEquipo}</td>
      <td><span style="font-weight:600;">${r.marca}</span> ${r.modelo}</td>
      <td>${formatDate(r.createdAt)}</td>
      <td>${statusBadge(r.status)}</td>
      <td><button class="btn btn-ghost btn-sm" onclick="openUserDetail('${r.id}');event.stopPropagation()">Ver →</button></td>
    </tr>
  `).join('');
}

async function openUserDetail(id) {
  if (!requestsCache.length) { try { await loadRequests(); } catch (err) { showToast('error', err.message); return; } }
  const r = findRequest(id);
  if (!r) return;
  const body = document.getElementById('modal-user-detail-body');
  body.innerHTML = `
    <span class="folio-badge">${r.folio}</span>
    <div class="flex items-center gap-2 mb-4">${statusBadge(r.status)}<span class="text-sm text-gray">Enviada el ${formatDate(r.createdAt)}</span></div>
    ${r.status !== 'Pendiente' ? progressTracker(r.status) : ''}
    <div class="detail-section">
      <div class="detail-section-title">Información del Solicitante</div>
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Solicitante</div><div class="detail-value">${r.userName}</div></div>
        <div class="detail-item"><div class="detail-label">Centro de trabajo</div><div class="detail-value">${r.campus}</div></div>
        <div class="detail-item"><div class="detail-label">Municipio</div><div class="detail-value">${r.municipality}</div></div>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Datos del Equipo</div>
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Tipo de equipo</div><div class="detail-value">${r.tipoEquipo}</div></div>
        <div class="detail-item"><div class="detail-label">Marca</div><div class="detail-value">${r.marca}</div></div>
        <div class="detail-item"><div class="detail-label">Modelo</div><div class="detail-value">${r.modelo}</div></div>
        <div class="detail-item"><div class="detail-label">Núm. de serie</div><div class="detail-value">${r.numeroSerie || '—'}</div></div>
        <div class="detail-item"><div class="detail-label">Núm. de inventario</div><div class="detail-value">${r.numeroInventario || '—'}</div></div>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Descripción del problema</div>
      <p style="font-size:0.9rem;color:var(--gray-700);line-height:1.6;">${r.descripcionProblema}</p>
    </div>
    ${r.diagnostico ? `<div class="detail-section"><div class="detail-section-title">✅ Diagnóstico del especialista</div><div style="background:var(--green-light);border-radius:var(--radius);padding:1rem;font-size:0.9rem;color:var(--gray-800);line-height:1.6;border-left:4px solid var(--green);">${r.diagnostico}</div></div>` : ''}
    ${r.status === 'Aceptada' ? `<div style="text-align:center;margin-top:1rem;"><button class="btn btn-gold" onclick="printDiagnosis('${r.id}')">🖨️ Imprimir diagnóstico</button></div>` : ''}
  `;
  openModal('modal-user-detail');
}

function progressTracker(status) {
  const steps = [
    { label: 'Enviada', key: 'all' },
    { label: 'En revisión', key: 'En revisión' },
    { label: 'Diagnóstico listo', key: 'Diagnóstico listo' }
  ];
  const idx = status === 'Diagnóstico listo' ? 2 : status === 'En revisión' ? 1 : 0;
  return `<div class="progress-tracker mb-4">` + steps.map((s,i) => {
    let cls = i < idx ? 'done' : i === idx ? 'active' : '';
    let dot = i < idx ? '✓' : i + 1;
    return `<div class="progress-step ${cls}"><div class="progress-dot">${dot}</div><div class="progress-step-label">${s.label}</div></div>`;
  }).join('') + `</div>`;
}

// =====================================================================
// TIPOS DE EQUIPO POR CATEGORÍA
// =====================================================================
const TIPOS_EQUIPO = {
  "Computadoras": [
    "PC de escritorio","Laptop / Notebook","Servidor","Tablet","All-in-One","Mac / iMac"
  ],
  "Redes": [
    "Router","Switch","Access Point (AP)","Firewall","Módem","Patch Panel","Cable de red / Patchcord","Convertidor de medios"
  ],
  "Periféricos": [
    "Monitor","Impresora","Escáner","Impresora multifuncional","Teclado","Mouse","Webcam","UPS / No-break"
  ],
  "Equipo de oficina": [
    "Fotocopiadora","Fax","Teléfono IP","Diadema / Headset","Lector de código de barras","Reloj checador"
  ],
  "Almacenamiento": [
    "Disco duro externo","Memoria USB","NAS (Almacenamiento en red)","Tarjeta SD / microSD"
  ],
  "Audio y video": [
    "Proyector","Pantalla interactiva","Bocinas","Micrófono","Cámara de videoconferencia","Televisión"
  ],
  "Otro": ["Otro (especificar en descripción)"]
};

// =====================================================================
// FIRMA CANVAS
// =====================================================================
let firmaIsDrawing = false;
let firmaHasData = false;

function initFirmaCanvas() {
  const canvas = document.getElementById('nr-firma-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#003865';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / r.width;
    const scaleY = canvas.height / r.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - r.left) * scaleX, y: (src.clientY - r.top) * scaleY };
  }
  function start(e) { e.preventDefault(); firmaIsDrawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
  function draw(e)  { e.preventDefault(); if (!firmaIsDrawing) return; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); firmaHasData = true; }
  function stop()   { firmaIsDrawing = false; }

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stop);
  canvas.addEventListener('mouseleave', stop);
  canvas.addEventListener('touchstart', start, {passive:false});
  canvas.addEventListener('touchmove', draw,  {passive:false});
  canvas.addEventListener('touchend', stop);
}

function clearFirma() {
  const canvas = document.getElementById('nr-firma-canvas');
  if (!canvas) return;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  firmaHasData = false;
}

function getFirmaDataURL() {
  const canvas = document.getElementById('nr-firma-canvas');
  return canvas ? canvas.toDataURL('image/png') : '';
}

// =====================================================================
// NEW REQUEST – helpers
// =====================================================================
function nrOnMunicipioChange() {
  const mun = document.getElementById('nr-municipio').value;
  const campusSel = document.getElementById('nr-centro');
  campusSel.innerHTML = '<option value="">Seleccionar plantel...</option>';
  (MUNICIPIOS_CAMPUS[mun] || []).forEach(c => {
    const o = document.createElement('option');
    o.value = c; o.textContent = c;
    campusSel.appendChild(o);
  });
}

function nrOnCategoriaChange() {
  const cat = document.getElementById('nr-categoria').value;
  const tipoSel = document.getElementById('nr-tipo');
  tipoSel.innerHTML = '<option value="">Seleccionar tipo...</option>';
  (TIPOS_EQUIPO[cat] || []).forEach(t => {
    const o = document.createElement('option');
    o.value = t; o.textContent = t;
    tipoSel.appendChild(o);
  });
}

// =====================================================================
// NEW REQUEST
// =====================================================================
function openNewRequestModal() {
  // Poblar municipio
  const munSel = document.getElementById('nr-municipio');
  munSel.innerHTML = '<option value="">Seleccionar municipio...</option>';
  Object.keys(MUNICIPIOS_CAMPUS).forEach(m => {
    const o = document.createElement('option');
    o.value = m; o.textContent = m;
    if (m === currentUser.municipality) o.selected = true;
    munSel.appendChild(o);
  });

  // Poblar planteles del municipio del usuario
  const campusSel = document.getElementById('nr-centro');
  campusSel.innerHTML = '<option value="">Seleccionar plantel...</option>';
  (MUNICIPIOS_CAMPUS[currentUser.municipality] || []).forEach(c => {
    const o = document.createElement('option');
    o.value = c; o.textContent = c;
    if (c === currentUser.campus) o.selected = true;
    campusSel.appendChild(o);
  });

  // Reset categoría y tipo
  document.getElementById('nr-categoria').value = '';
  document.getElementById('nr-tipo').innerHTML = '<option value="">— Primero selecciona categoría —</option>';

  // Hoy como fecha por defecto
  document.getElementById('nr-fecha').value = new Date().toISOString().split('T')[0];
  document.getElementById('nr-lugar').value = currentUser.municipality || '';

  document.getElementById('nr-nombre').value = currentUser.name;
  document.getElementById('nr-marca').value = '';
  document.getElementById('nr-modelo').value = '';
  document.getElementById('nr-serie').value = '';
  document.getElementById('nr-inventario').value = '';
  document.getElementById('nr-descripcion').value = '';
  document.getElementById('nr-error').classList.add('hidden');

  // Limpiar firma e inicializar canvas
  clearFirma();
  setTimeout(initFirmaCanvas, 50);

  openModal('modal-new-request');
}

async function submitNewRequest() {
  const nombre     = document.getElementById('nr-nombre').value.trim();
  const municipio  = document.getElementById('nr-municipio').value;
  const campus     = document.getElementById('nr-centro').value;
  const lugar      = document.getElementById('nr-lugar').value.trim();
  const fecha      = document.getElementById('nr-fecha').value;
  const categoria  = document.getElementById('nr-categoria').value;
  const tipo       = document.getElementById('nr-tipo').value;
  const marca      = document.getElementById('nr-marca').value.trim();
  const modelo     = document.getElementById('nr-modelo').value.trim();
  const descripcion= document.getElementById('nr-descripcion').value.trim();

  document.getElementById('nr-error').classList.add('hidden');

  if (!nombre)     { showNRError('El nombre del solicitante es obligatorio.'); return; }
  if (!municipio)  { showNRError('Selecciona el municipio.'); return; }
  if (!campus)     { showNRError('Selecciona el centro de trabajo / plantel.'); return; }
  if (!lugar)      { showNRError('Indica el lugar de entrega.'); return; }
  if (!fecha)      { showNRError('Selecciona la fecha.'); return; }
  if (!categoria)  { showNRError('Selecciona la categoría del equipo.'); return; }
  if (!tipo)       { showNRError('Selecciona el tipo de equipo.'); return; }
  if (!marca)      { showNRError('La marca del equipo es obligatoria.'); return; }
  if (!modelo)     { showNRError('El modelo del equipo es obligatorio.'); return; }
  if (!descripcion){ showNRError('Describe el problema o síntomas del equipo.'); return; }
  if (!firmaHasData){ showNRError('Por favor firma la solicitud en el recuadro de firma.'); return; }

  try {
    const data = await apiFetch('solicitudes.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create',
        solicitante: nombre, municipio, campus, lugar, fecha,
        categoria, tipoEquipo: tipo, marca, modelo,
        numeroSerie: document.getElementById('nr-serie').value.trim(),
        numeroInventario: document.getElementById('nr-inventario').value.trim(),
        descripcionProblema: descripcion,
        firmaSolicitante: getFirmaDataURL()
      })
    });
    closeModal('modal-new-request');
    await renderUserRequests();
    showToast('success', `✅ Solicitud ${data.folio} enviada exitosamente.`);
  } catch (err) {
    showNRError(err.message);
  }
}

function showNRError(msg) {
  document.getElementById('nr-error-msg').textContent = msg;
  document.getElementById('nr-error').classList.remove('hidden');
}

// =====================================================================
// ADMIN DASHBOARD
// =====================================================================
function populateAdminFilters() {
  const munSel = document.getElementById('filter-municipio');
  munSel.innerHTML = '<option value="">Todos los municipios</option>';
  Object.keys(MUNICIPIOS_CAMPUS).forEach(m => {
    const opt = document.createElement('option'); opt.value = m; opt.textContent = m; munSel.appendChild(opt);
  });
  document.getElementById('filter-municipio').addEventListener('change', () => {
    const mun = document.getElementById('filter-municipio').value;
    const campusSel = document.getElementById('filter-campus');
    campusSel.innerHTML = '<option value="">Todos los planteles</option>';
    if (mun) {
      (MUNICIPIOS_CAMPUS[mun] || []).forEach(c => {
        const opt = document.createElement('option'); opt.value = c; opt.textContent = c; campusSel.appendChild(opt);
      });
    }
    applyFilters();
  });
}

function renderAdminStats() {
  const reqs = getRequests();
  const total = reqs.length;
  const pending = reqs.filter(r => r.status === 'Pendiente').length;
  const review = reqs.filter(r => r.status === 'En revisión').length;
  const done = reqs.filter(r => r.status === 'Diagnóstico listo').length;
  document.getElementById('admin-stats').innerHTML = `
    <div class="stat-card blue"><div class="stat-icon">📊</div><div class="stat-info"><div class="stat-value">${total}</div><div class="stat-label">Total solicitudes</div></div></div>
    <div class="stat-card gold"><div class="stat-icon">⏳</div><div class="stat-info"><div class="stat-value">${pending}</div><div class="stat-label">Pendientes</div></div></div>
    <div class="stat-card amber"><div class="stat-icon">🔍</div><div class="stat-info"><div class="stat-value">${review}</div><div class="stat-label">En revisión</div></div></div>
    <div class="stat-card green"><div class="stat-icon">✅</div><div class="stat-info"><div class="stat-value">${done}</div><div class="stat-label">Completadas</div></div></div>
  `;
}

function getFilteredRequests() {
  let reqs = getRequests();
  const mun = document.getElementById('filter-municipio').value;
  const campus = document.getElementById('filter-campus').value;
  const status = document.getElementById('filter-status').value;
  const from = document.getElementById('filter-from').value;
  const to = document.getElementById('filter-to').value;
  if (mun) reqs = reqs.filter(r => r.municipality === mun);
  if (campus) reqs = reqs.filter(r => r.campus === campus);
  if (status) reqs = reqs.filter(r => r.status === status);
  if (from) reqs = reqs.filter(r => r.createdAt >= from);
  if (to) reqs = reqs.filter(r => r.createdAt <= to + 'T23:59:59');
  return reqs.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
}

function applyFilters() { renderAdminRequests(); }

function clearFilters() {
  document.getElementById('filter-municipio').value = '';
  document.getElementById('filter-campus').innerHTML = '<option value="">Todos</option>';
  document.getElementById('filter-status').value = '';
  document.getElementById('filter-from').value = '';
  document.getElementById('filter-to').value = '';
  renderAdminRequests();
}

function renderAdminRequests() {
  const reqs = getFilteredRequests();
  const tbody = document.getElementById('admin-requests-tbody');
  const count = document.getElementById('admin-req-count');
  count.textContent = reqs.length + ' resultado' + (reqs.length !== 1 ? 's' : '');

  if (reqs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🔍</div><h3>Sin resultados</h3><p>No hay solicitudes que coincidan con los filtros seleccionados.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = reqs.map(r => `
    <tr>
      <td><span style="font-weight:700;color:var(--blue);font-size:0.8rem;">${r.folio}</span></td>
      <td><span style="font-weight:600;">${r.userName}</span></td>
      <td>${r.municipality}</td>
      <td style="max-width:160px;" class="truncate" title="${r.campus}">${r.campus}</td>
      <td>${r.tipoEquipo}</td>
      <td>${formatDate(r.createdAt)}</td>
      <td>${statusBadge(r.status)}</td>
      <td>
        <button class="btn btn-primary btn-sm" onclick="openAdminDetail('${r.id}')">🔧 Gestionar</button>
      </td>
    </tr>
  `).join('');
}

function openAdminDetail(id) {
  const r = findRequest(id);
  if (!r) return;
  currentAdminRequest = r;

  const yaAceptada = r.status === 'Aceptada';

  const body = document.getElementById('modal-admin-detail-body');
  body.innerHTML = `
    <span class="folio-badge">${r.folio}</span>

    <!-- Firma del solicitante (si existe) -->
    ${r.firmaDataURL ? `
    <div class="detail-section">
      <div class="detail-section-title">✍️ Firma del solicitante</div>
      <div style="border:1px solid var(--gray-200);border-radius:8px;padding:6px;background:#f8faff;display:inline-block;">
        <img src="${r.firmaDataURL}" style="max-width:320px;height:80px;object-fit:contain;display:block;" alt="Firma solicitante">
      </div>
    </div>` : ''}

    <div class="detail-section">
      <div class="detail-section-title">Información del Solicitante</div>
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Solicitante</div><div class="detail-value">${r.userName}</div></div>
        <div class="detail-item"><div class="detail-label">Centro de trabajo</div><div class="detail-value">${r.campus}</div></div>
        <div class="detail-item"><div class="detail-label">Municipio</div><div class="detail-value">${r.municipality}</div></div>
        <div class="detail-item"><div class="detail-label">Lugar y fecha</div><div class="detail-value">${r.lugar || '—'} — ${r.fecha || formatDate(r.createdAt)}</div></div>
      </div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">Datos del Equipo</div>
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">Categoría</div><div class="detail-value">${r.categoriaEquipo || '—'}</div></div>
        <div class="detail-item"><div class="detail-label">Tipo de equipo</div><div class="detail-value">${r.tipoEquipo}</div></div>
        <div class="detail-item"><div class="detail-label">Marca</div><div class="detail-value">${r.marca}</div></div>
        <div class="detail-item"><div class="detail-label">Modelo</div><div class="detail-value">${r.modelo}</div></div>
        <div class="detail-item"><div class="detail-label">Núm. de serie</div><div class="detail-value">${r.numeroSerie || '—'}</div></div>
        <div class="detail-item"><div class="detail-label">Núm. de inventario</div><div class="detail-value">${r.numeroInventario || '—'}</div></div>
      </div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">Descripción del problema</div>
      <div style="background:var(--gray-50);border-radius:var(--radius);padding:0.85rem;font-size:0.9rem;color:var(--gray-700);line-height:1.6;border-left:4px solid var(--gold);">${r.descripcionProblema}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">⚙️ Gestión administrativa</div>
      <div style="display:flex;flex-direction:column;gap:1rem;">

        <div class="form-group">
          <label class="form-label" for="admin-status-sel">Estado de la solicitud</label>
          <select class="form-control" id="admin-status-sel" ${yaAceptada ? 'disabled' : ''}>
            <option value="Pendiente"        ${r.status==='Pendiente'       ?'selected':''}>⏳ Pendiente</option>
            <option value="En revisión"      ${r.status==='En revisión'     ?'selected':''}>🔍 En revisión</option>
            <option value="Diagnóstico listo"${r.status==='Diagnóstico listo'?'selected':''}>📋 Diagnóstico listo</option>
            <option value="Aceptada"         ${r.status==='Aceptada'        ?'selected':''}>✅ Aceptada</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="admin-diag-txt">Diagnóstico del especialista <span class="required">*</span></label>
          <textarea class="form-control" id="admin-diag-txt" rows="5"
            placeholder="Escribe aquí el diagnóstico técnico detallado del equipo..."
            ${yaAceptada ? 'disabled' : ''}>${r.diagnostico}</textarea>
        </div>

        <!-- Firma del administrador -->
        <div class="form-group">
          <label class="form-label">
            Firma del especialista / administrador
            ${yaAceptada ? '' : '<span class="required">*</span>'}
          </label>
          ${yaAceptada && r.firmaAdminDataURL ? `
            <div style="border:2px solid #22c55e;border-radius:10px;padding:6px;background:#f0fdf4;">
              <img src="${r.firmaAdminDataURL}" style="max-width:400px;height:100px;object-fit:contain;display:block;" alt="Firma especialista">
              <p style="margin:4px 0 0;font-size:.75rem;color:#16a34a;text-align:center;">✅ Solicitud aceptada y firmada</p>
            </div>
          ` : `
            <div style="border:2px dashed var(--primary);border-radius:10px;padding:6px;background:#f8faff;position:relative;">
              <canvas id="admin-firma-canvas" width="640" height="110"
                style="display:block;width:100%;height:110px;cursor:crosshair;touch-action:none;border-radius:6px;background:#fff;">
              </canvas>
              <button type="button" onclick="clearAdminFirma()"
                style="position:absolute;top:8px;right:8px;background:var(--gray-200);border:none;border-radius:6px;padding:3px 10px;cursor:pointer;font-size:.8rem;color:var(--gray-600);">
                🗑️ Limpiar
              </button>
              <p style="margin:4px 0 0;font-size:.75rem;color:var(--gray-500);text-align:center;">
                Firma con el mouse o dedo — requerida para <strong>Aceptar</strong>
              </p>
            </div>
          `}
        </div>

      </div>
    </div>
  `;

  const footer = document.getElementById('modal-admin-detail-footer');
  if (yaAceptada) {
    footer.innerHTML = `
      <button class="btn btn-ghost" onclick="closeModal('modal-admin-detail')">Cerrar</button>
      <button class="btn btn-gold" onclick="printDiagnosis('${r.id}')">🖨️ Imprimir diagnóstico</button>
    `;
  } else {
    footer.innerHTML = `
      <button class="btn btn-ghost" onclick="closeModal('modal-admin-detail')">Cancelar</button>
      <button class="btn btn-primary" onclick="saveAdminChanges('${r.id}')">💾 Guardar borrador</button>
      <button class="btn btn-gold" onclick="printDiagnosis('${r.id}')">🖨️ Imprimir</button>
      <button class="btn" style="background:#22c55e;color:#fff;font-weight:600;" onclick="aceptarSolicitud('${r.id}')">✅ Aceptar y firmar</button>
    `;
  }

  openModal('modal-admin-detail');

  // Inicializar canvas de firma del admin (solo si no está aceptada)
  if (!yaAceptada) {
    setTimeout(() => initAdminFirmaCanvas(), 50);
  }
}

// ── Canvas firma admin ────────────────────────────────────────────────
let adminFirmaIsDrawing = false;
let adminFirmaHasData   = false;

function initAdminFirmaCanvas() {
  const canvas = document.getElementById('admin-firma-canvas');
  if (!canvas) return;
  adminFirmaHasData = false;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#003865';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  }
  function start(e) { e.preventDefault(); adminFirmaIsDrawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
  function draw(e)  { e.preventDefault(); if (!adminFirmaIsDrawing) return; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); adminFirmaHasData = true; }
  function stop()   { adminFirmaIsDrawing = false; }

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup',   stop);
  canvas.addEventListener('mouseleave',stop);
  canvas.addEventListener('touchstart',start, {passive:false});
  canvas.addEventListener('touchmove', draw,  {passive:false});
  canvas.addEventListener('touchend',  stop);
}

function clearAdminFirma() {
  const canvas = document.getElementById('admin-firma-canvas');
  if (!canvas) return;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  adminFirmaHasData = false;
}

function getAdminFirmaDataURL() {
  const canvas = document.getElementById('admin-firma-canvas');
  return canvas ? canvas.toDataURL('image/png') : '';
}

// ── Guardar borrador (sin firma obligatoria) ─────────────────────────
async function saveAdminChanges(id) {
  const r = findRequest(id);
  if (!r) return;
  const payload = {
    action: 'draft',
    id,
    status: document.getElementById('admin-status-sel').value,
    diagnostico: document.getElementById('admin-diag-txt').value.trim()
  };
  // Si hay firma dibujada, guardarla como borrador
  if (adminFirmaHasData) payload.firmaAdmin = getAdminFirmaDataURL();
  try {
    await apiFetch('solicitudes.php', { method: 'POST', body: JSON.stringify(payload) });
    closeModal('modal-admin-detail');
    await loadRequests();
    renderAdminStats();
    renderAdminRequests();
    showToast('success', `💾 Solicitud ${r.folio} guardada como borrador.`);
  } catch (err) {
    showToast('error', err.message);
  }
}

// ── Aceptar y firmar (firma obligatoria + estado = Aceptada) ─────────
async function aceptarSolicitud(id) {
  const diag = document.getElementById('admin-diag-txt').value.trim();
  if (!diag) { showToast('error','⚠️ Escribe el diagnóstico antes de aceptar.'); return; }
  if (!adminFirmaHasData) { showToast('error','✍️ Debes firmar antes de aceptar la solicitud.'); return; }

  try {
    const data = await apiFetch('solicitudes.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'accept',
        id,
        diagnostico: diag,
        firmaAdmin: getAdminFirmaDataURL()
      })
    });
    closeModal('modal-admin-detail');
    await loadRequests();
    renderAdminStats();
    renderAdminRequests();

    // ── Mostrar confirmación con opción de imprimir ───────────────────
    showPrintConfirm(data.folio, id);
  } catch (err) {
    showToast('error', err.message);
  }
}

function showPrintConfirm(folio, id) {
  // Eliminar cualquier confirmación previa
  document.getElementById('print-confirm-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'print-confirm-overlay';
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;
    display:flex;align-items:center;justify-content:center;animation:fadeIn .2s;
  `;
  overlay.innerHTML = `
    <div style="background:#fff;border-radius:16px;padding:2rem;max-width:420px;width:90%;
                box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;">
      <div style="font-size:3rem;margin-bottom:.5rem;">✅</div>
      <h3 style="color:#003865;margin:0 0 .5rem;font-size:1.3rem;">¡Solicitud aceptada!</h3>
      <p style="color:#555;font-size:.95rem;margin:0 0 1.5rem;">
        <strong>${folio}</strong> ha sido aceptada y firmada.<br>
        ¿Deseas imprimir el diagnóstico ahora?
      </p>
      <div style="display:flex;gap:.75rem;justify-content:center;flex-wrap:wrap;">
        <button onclick="document.getElementById('print-confirm-overlay').remove();"
          style="padding:.6rem 1.4rem;border:2px solid #d1d5db;border-radius:8px;
                 background:#fff;color:#555;cursor:pointer;font-size:.9rem;font-weight:500;">
          Ahora no
        </button>
        <button onclick="document.getElementById('print-confirm-overlay').remove(); printDiagnosis('${id}');"
          style="padding:.6rem 1.6rem;border:none;border-radius:8px;
                 background:#F5A800;color:#003865;cursor:pointer;font-size:.9rem;font-weight:700;
                 box-shadow:0 2px 8px rgba(245,168,0,.4);">
          🖨️ Imprimir diagnóstico
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

// =====================================================================
// PRINT
// =====================================================================
async function printDiagnosis(id) {
  let r;
  try {
    r = await apiFetch('solicitudes.php?id=' + encodeURIComponent(id) + '&print=1');
  } catch (err) {
    showToast('error', err.message);
    return;
  }
  if (!r) return;
  closeModal('modal-admin-detail');
  closeModal('modal-user-detail');
  previousView = currentUser && currentUser.role === 'admin' ? 'admin' : 'user';

  const lugarFecha = r.lugar && r.fecha
    ? `${r.lugar} — ${new Date(r.fecha + 'T12:00:00').toLocaleDateString('es-MX',{year:'numeric',month:'long',day:'numeric'})}`
    : `Colima, Colima — ${new Date().toLocaleDateString('es-MX',{year:'numeric',month:'long',day:'numeric'})}`;

  const fields = [
    { label: 'Nombre del solicitante', value: r.userName },
    { label: 'Centro de trabajo',      value: r.campus },
    { label: 'Municipio',              value: r.municipality },
    { label: 'Folio',                  value: r.folio },
    { label: 'Categoría',              value: r.categoriaEquipo || '—' },
    { label: 'Tipo de equipo',         value: r.tipoEquipo },
    { label: 'Marca',                  value: r.marca },
    { label: 'Modelo',                 value: r.modelo },
    { label: 'Número de serie',        value: r.numeroSerie || '—' },
    { label: 'Número de inventario',   value: r.numeroInventario || '—' },
    { label: 'Lugar y fecha',          value: lugarFecha },
  ];

  document.getElementById('print-fields').innerHTML = fields.map(f => `
    <div class="print-field">
      <div class="print-field-label">${f.label}</div>
      <div class="print-field-value">${f.value}</div>
    </div>
  `).join('');

  document.getElementById('print-diagnostico-box').textContent = r.diagnostico || '(Sin diagnóstico registrado aún)';

  // ── Firmas en la hoja de impresión ──────────────────────────────
  const firmasDiv = document.getElementById('print-firmas');
  if (firmasDiv) {
    const estadoBadge = r.status === 'Aceptada'
      ? `<div style="text-align:center;margin-bottom:1.2rem;">
           <span style="display:inline-block;background:#22c55e;color:#fff;padding:4px 18px;border-radius:20px;font-weight:700;font-size:.9rem;letter-spacing:.5px;">
             ✅ SOLICITUD ACEPTADA
           </span>
           <div style="font-size:.78rem;color:#555;margin-top:4px;">
             ${r.fechaAceptacion ? new Date(r.fechaAceptacion).toLocaleString('es-MX') : ''}
           </div>
         </div>`
      : '';

    const firmaSolicitante = r.firmaDataURL
      ? `<img src="${r.firmaDataURL}" style="height:72px;max-width:260px;object-fit:contain;display:block;margin:0 auto;" alt="Firma solicitante">`
      : `<div style="border-top:1px solid #333;width:220px;margin:0 auto;padding-top:4px;"></div>`;

    const firmaEspecialista = r.firmaAdminDataURL
      ? `<img src="${r.firmaAdminDataURL}" style="height:72px;max-width:260px;object-fit:contain;display:block;margin:0 auto;" alt="Firma especialista">`
      : `<div style="border-top:1px solid #333;width:220px;margin:0 auto;padding-top:4px;"></div>`;

    firmasDiv.innerHTML = `
      ${estadoBadge}
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1.5rem;margin-top:2rem;">
        <div style="text-align:center;">
          ${firmaSolicitante}
          <div style="font-size:.78rem;margin-top:6px;color:#333;">
            Nombre y firma del solicitante<br>que entrega el equipo
          </div>
        </div>
        <div style="text-align:center;">
          ${firmaEspecialista}
          <div style="font-size:.78rem;margin-top:6px;color:#333;">
            <strong>Ing. Juan Francisco Vaca Gutiérrez</strong><br>
            Nombre y firma del Especialista que revisó
          </div>
        </div>
        <div style="text-align:center;">
          <div style="border:1px dashed #aaa;min-height:72px;width:160px;margin:0 auto;display:flex;align-items:center;justify-content:center;">
            <span style="font-size:.7rem;color:#aaa;">SELLO</span>
          </div>
          <div style="font-size:.78rem;margin-top:6px;color:#333;">
            Vo. bo. del Director General<br>Sello de la Dirección
          </div>
        </div>
      </div>
    `;
  }

  showView('view-print');
}

function closePrintView() {
  if (previousView === 'admin') showAdminDashboard();
  else showUserDashboard();
}

// =====================================================================
// MODAL HELPERS
// =====================================================================
function openModal(id) { document.getElementById(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); document.body.style.overflow = ''; }
function closeModalOnOverlay(e, id) { if (e.target.id === id) closeModal(id); }

// =====================================================================
// STATUS HELPERS
// =====================================================================
function statusBadge(status) {
  if (status === 'Pendiente')        return `<span class="badge badge-pending">⏳ Pendiente</span>`;
  if (status === 'En revisión')      return `<span class="badge badge-review">🔍 En revisión</span>`;
  if (status === 'Diagnóstico listo')return `<span class="badge badge-done">📋 Diagnóstico listo</span>`;
  if (status === 'Aceptada')         return `<span class="badge badge-accepted">✅ Aceptada</span>`;
  return `<span class="badge">${status}</span>`;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-MX', { day:'2-digit', month:'short', year:'numeric' });
}

// =====================================================================
// TOAST
// =====================================================================
function showToast(type, message, duration = 4000) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('fade-out'); setTimeout(() => toast.remove(), 300); }, duration);
}