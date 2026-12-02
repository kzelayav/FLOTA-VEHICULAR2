/* ====================================================
   ASSETS MODULE — Registro de Activos
   ==================================================== */

const AssetsModule = {
  view: 'table', // 'table' | 'cards'
  filter: { search:'', type:'', status:'', location:'', area:'', localidad:'', departamento:'' },
  currentPage: 1,
  perPage: 10,
  selectedAssetId: null, // V2 display-only row selection: one asset id, in-memory only, never persisted/audited

  render() {
    const assets      = DB.getAssets();
    const types       = [...new Set(assets.map(a=>a.type))].filter(Boolean);
    const locations   = [...new Set(assets.map(a=>a.location))].filter(Boolean);
    const areas       = [...new Set(assets.map(a=>a.area))].filter(Boolean);
    const localidades = [...new Set(assets.map(a=>a.localidad))].filter(Boolean);
    const deptos      = [...new Set(assets.map(a=>a.departamento))].filter(Boolean);
    const total = assets.length;
    const op    = assets.filter(a=>a.status==='operativo').length;
    const mnt   = assets.filter(a=>a.status==='mantenimiento').length;
    const out   = assets.filter(a=>a.status==='fuera').length;

    return `
    <div class="page-header assets-v2-header">
      <div class="page-header-left assets-v2-header-left">
        <div class="assets-v2-title-row">
          <h2>🚛 Registro de Activos</h2>
          <span class="assets-count-badge" aria-label="${total} activos registrados">${total} activos registrados</span>
        </div>
        <p>Gestión de vehículos, equipos y maquinaria de la flota</p>
      </div>
      <div class="page-header-right assets-toolbar assets-v2-toolbar">
        <div class="assets-v2-view-switch" role="group" aria-label="Cambiar vista de activos">
          <button class="btn btn-outline btn-sm assets-v2-view-btn" id="assets-view-table" aria-pressed="${this.view==='table'}" aria-label="Vista Tabla" onclick="if(AssetsModule.view!=='table'){AssetsModule.toggleView()}">📊 Vista Tabla</button>
          <button class="btn btn-outline btn-sm assets-v2-view-btn" id="assets-view-cards" aria-pressed="${this.view==='cards'}" aria-label="Vista Tarjetas" onclick="if(AssetsModule.view!=='cards'){AssetsModule.toggleView()}">📋 Vista Tarjetas</button>
        </div>
        ${Auth.can('assets') && !['consulta'].includes(Auth.getSession()?.role) ? `
          ${Auth.isAdmin() ? `
          <span class="assets-toolbar-group">
          <button class="btn btn-outline btn-sm assets-toolbar-btn" onclick="AssetsModule.downloadTemplate()">📂 Plantilla Excel</button>
          <button class="btn btn-outline btn-sm assets-toolbar-btn assets-import-btn" onclick="document.getElementById('assets-import-file').click()">
            📤 Importar Excel
          </button>
          <input type="file" id="assets-import-file" class="assets-hidden-input" accept=".xlsx,.xls,.csv" onchange="AssetsModule.importExcel(event)">
          </span>
          ` : ''}
          <button class="btn btn-primary" onclick="AssetsModule.openModal()">➕ Nuevo Activo</button>
        ` : ''}
      </div>
    </div>

    <!-- Summary -->
    <div class="assets-v2-kpi-grid">
      <div class="assets-v2-kpi assets-v2-kpi-total">
        <div class="assets-v2-kpi-icon" aria-hidden="true">🗂️</div>
        <div class="assets-v2-kpi-value">${total}</div>
        <div class="assets-v2-kpi-label">Total Activos</div>
        <div class="assets-v2-kpi-context">Activos registrados</div>
      </div>
      <div class="assets-v2-kpi assets-v2-kpi-success">
        <div class="assets-v2-kpi-icon" aria-hidden="true">✅</div>
        <div class="assets-v2-kpi-value text-success">${op}</div>
        <div class="assets-v2-kpi-label">Operativos</div>
        <div class="assets-v2-kpi-context">Disponibles para operación</div>
      </div>
      <div class="assets-v2-kpi assets-v2-kpi-warning">
        <div class="assets-v2-kpi-icon" aria-hidden="true">🔧</div>
        <div class="assets-v2-kpi-value text-warning">${mnt}</div>
        <div class="assets-v2-kpi-label">En Mantenimiento</div>
        <div class="assets-v2-kpi-context">Unidades en revisión</div>
      </div>
      <div class="assets-v2-kpi assets-v2-kpi-danger">
        <div class="assets-v2-kpi-icon" aria-hidden="true">🔴</div>
        <div class="assets-v2-kpi-value text-danger">${out}</div>
        <div class="assets-v2-kpi-label">Fuera de Servicio</div>
        <div class="assets-v2-kpi-context">Requieren atención</div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filter-bar assets-filter-surface assets-v2-filters">
      <div class="assets-v2-filter-primary">
      <div class="search-input assets-filter-search">
        <label class="assets-visually-hidden" for="asset-search">Buscar activos</label>
        <span class="search-icon" aria-hidden="true">🔍</span>
        <input class="form-control assets-filter-control" type="text" placeholder="Buscar código, marca, modelo, placa..." id="asset-search"
          value="${this.filter.search}" oninput="AssetsModule.setFilter('search',this.value)">
      </div>
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-type">Tipo de activo</label>
        <select class="form-control assets-filter-control" id="asset-filter-type" onchange="AssetsModule.setFilter('type',this.value)">
        <option value="">Todos los tipos</option>
        ${['Motocicleta','Camioneta','Carro','Camión','Montacarga','Cabezal','Remolque','Tractor','Generador','Equipo Industrial'].map(t=>`<option value="${t}" ${this.filter.type===t?'selected':''}>${t}</option>`).join('')}
      </select>
      </div>
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-status">Estado del activo</label>
        <select class="form-control assets-filter-control" id="asset-filter-status" onchange="AssetsModule.setFilter('status',this.value)">
        <option value="">Todos los estados</option>
        <option value="operativo"    ${this.filter.status==='operativo'?'selected':''}>✅ Operativo</option>
        <option value="mantenimiento"${this.filter.status==='mantenimiento'?'selected':''}>🔧 Mantenimiento</option>
        <option value="fuera"        ${this.filter.status==='fuera'?'selected':''}>🔴 Fuera de Servicio</option>
      </select>
      </div>
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-location">Planta o ubicación</label>
        <select class="form-control assets-filter-control" id="asset-filter-location" onchange="AssetsModule.setFilter('location',this.value)">
        <option value="">Todas las plantas</option>
        ${locations.map(l=>`<option value="${l}" ${this.filter.location===l?'selected':''}>${l}</option>`).join('')}
      </select>
      </div>
      </div>
      <div class="assets-v2-filter-secondary">
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-area">Área</label>
        <select class="form-control assets-filter-control" id="asset-filter-area" onchange="AssetsModule.setFilter('area',this.value)">
        <option value="">Todas las áreas</option>
        ${areas.map(a=>`<option value="${a}" ${this.filter.area===a?'selected':''}>${a}</option>`).join('')}
      </select>
      </div>
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-localidad">Código de localidad</label>
        <select class="form-control assets-filter-control" id="asset-filter-localidad" onchange="AssetsModule.setFilter('localidad',this.value)">
        <option value="">Todos los códigos de localidad</option>
        ${localidades.map(l=>`<option value="${l}" ${this.filter.localidad===l?'selected':''}>${l}</option>`).join('')}
      </select>
      </div>
      <div class="assets-filter-field">
        <label class="assets-visually-hidden" for="asset-filter-departamento">Departamento</label>
        <select class="form-control assets-filter-control" id="asset-filter-departamento" onchange="AssetsModule.setFilter('departamento',this.value)">
        <option value="">Todos los departamentos</option>
        ${deptos.map(d=>`<option value="${d}" ${this.filter.departamento===d?'selected':''}>${d}</option>`).join('')}
      </select>
      </div>
      </div>
    </div>

    <!-- Content -->
    <div id="assets-content">${this.renderContent()}</div>

    <!-- Modal placeholder -->
    <div id="asset-modal-placeholder"></div>`;
  },

  renderContent() {
    let data = DB.getAssets();
    const totalCount = data.length;
    const f  = this.filter;
    if (f.search)       data = data.filter(a => `${a.code}${a.brand}${a.model}${a.plate}${a.type}${a.area||''}${a.localidad||''}${a.departamento||''}`.toLowerCase().includes(f.search.toLowerCase()));
    if (f.type)         data = data.filter(a => a.type === f.type);
    if (f.status)       data = data.filter(a => a.status === f.status);
    if (f.location)     data = data.filter(a => a.location === f.location);
    if (f.area)         data = data.filter(a => a.area === f.area);
    if (f.localidad)    data = data.filter(a => a.localidad === f.localidad);
    if (f.departamento) data = data.filter(a => a.departamento === f.departamento);

    const filteredCount = data.length;
    const filtersActive = Boolean(f.search || f.type || f.status || f.location || f.area || f.localidad || f.departamento);
    const metaText = filteredCount === 0
      ? (filtersActive ? `Sin resultados para los filtros aplicados de ${totalCount} registrados` : `Sin activos registrados`)
      : (filtersActive ? `${filteredCount} activos coinciden con los filtros de ${totalCount} registrados` : `Mostrando ${filteredCount} activos de ${totalCount} registrados`);
    const metaHtml = `<div class="assets-results-meta" role="status">${metaText}</div>`;

    if (data.length === 0) {
      this.selectedAssetId = null;
      const emptyStateHtml = `<div class="empty-state assets-empty-state"><div class="empty-icon" aria-hidden="true">🚛</div><h3>Sin activos</h3><p>Agrega el primer activo de tu flota.</p></div>`;
      if (this.view === 'cards') return `${metaHtml}${emptyStateHtml}`;
      return `${metaHtml}<div class="assets-v2-content-grid">${emptyStateHtml}<aside class="card assets-v2-detail-panel" aria-label="Ficha del activo seleccionado"><div class="assets-v2-panel-head"><h3>Ficha del Activo</h3></div><div class="empty-state assets-v2-panel-empty"><div class="empty-icon" aria-hidden="true">🚛</div><h3>Sin activo seleccionado</h3><p>No hay activos para mostrar.</p></div></aside></div>`;
    }

    if (this.view === 'cards') return `${metaHtml}${this.renderCards(data)}`;
    return `${metaHtml}${this.renderTable(data)}`;
  },

  renderTable(data) {
    const start = (this.currentPage-1)*this.perPage;
    const page  = data.slice(start, start+this.perPage);
    const pages = Math.ceil(data.length/this.perPage);
    const canEdit = Auth.getSession()?.role !== 'consulta';

    // V2 display-only selection reconciliation: effective selection is always a real
    // id from the current page (first row fallback, null when empty). Stored hint is
    // refreshed so table and panel can never disagree; view/currentPage untouched,
    // nothing persisted, nothing audited.
    const pageIds = page.map(a=>a.id);
    if (!pageIds.includes(this.selectedAssetId)) {
      this.selectedAssetId = pageIds[0] || null;
    }
    const sel = this.selectedAssetId ? DB.getAsset(this.selectedAssetId) : null;
    // V2 read-only aggregates — expressions identical to viewDetail (no persistence).
    const selTotalCost = sel ? [
      ...DB.getPreventive().filter(p=>p.assetId===sel.id),
      ...DB.getCorrective().filter(c=>c.assetId===sel.id)
    ].reduce((s,r)=>s+(parseFloat(r.cost||r.totalCost)||0),0) : 0;
    const selFaults = sel ? DB.getCorrective().filter(c=>c.assetId===sel.id).length : 0;

    return `
    <div class="assets-v2-content-grid">
    <section class="card assets-table-shell assets-v2-table-region" aria-label="Listado de activos">
      <div class="table-wrapper assets-table-wrapper">
        <table class="assets-table">
          <thead><tr>
            <th scope="col" class="assets-col-status"><span class="assets-visually-hidden">Estado visual</span><span aria-hidden="true">•</span></th><th scope="col">Código</th><th scope="col">Tipo</th><th scope="col">Marca / Modelo</th><th scope="col">Año</th>
            <th scope="col">Placa</th><th scope="col">Ubicación</th><th scope="col">Área</th><th scope="col">Código de localidad</th><th scope="col">Departamento</th>
            <th scope="col">Responsable</th><th scope="col">Estado</th><th scope="col">Medidor</th><th scope="col">Acciones</th>
          </tr></thead>
          <tbody>
            ${page.map(a=>{
              const isSel = sel && a.id===sel.id;
              return `
            <tr class="assets-table-row${isSel?' assets-v2-selected':''}" tabindex="0" aria-selected="${isSel?'true':'false'}" aria-label="Seleccionar activo ${a.code}" onclick="AssetsModule.selectAsset('${a.id}')" onkeydown="if(event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();AssetsModule.selectAsset('${a.id}')}">
              <td><span class="semaphore ${a.status==='operativo'?'sem-green':a.status==='mantenimiento'?'sem-yellow':'sem-red'}" aria-hidden="true"></span></td>
              <td><button class="assets-v2-select" aria-pressed="${isSel?'true':'false'}" aria-label="Seleccionar activo ${a.code}" title="Seleccionar ${a.code}" onclick="event.stopPropagation();AssetsModule.selectAsset('${a.id}')"><strong class="assets-code-emphasis">${a.code}</strong></button></td>
              <td><span aria-hidden="true">${getAssetIcon(a.type)}</span> ${a.type}</td>
              <td><span class="assets-brand">${a.brand}</span> <span class="assets-model">${a.model}</span></td>
              <td>${a.year}</td>
              <td>${a.plate||'—'}</td>
              <td>${a.location||'—'}</td>
              <td class="text-sm">${a.area||'—'}</td>
              <td class="text-sm">${a.localidad||'—'}</td>
              <td class="text-sm">${a.departamento||'—'}</td>
              <td class="text-sm text-muted">${a.responsible||'—'}</td>
              <td>${statusBadge(a.status)}</td>
              <td class="text-sm">${a.currentKm>0?fmtKm(a.currentKm):''}${a.currentHours>0?fmtHours(a.currentHours):''}</td>
              <td>
                <div class="table-actions assets-action-group">
                  <button class="btn btn-outline btn-icon btn-sm" onclick="event.stopPropagation();AssetsModule.viewDetail('${a.id}')" title="Ver detalle" aria-label="Ver detalle de ${a.code}">👁️</button>
                  ${canEdit?`<button class="btn btn-outline btn-icon btn-sm" onclick="event.stopPropagation();AssetsModule.openModal('${a.id}')" title="Editar" aria-label="Editar ${a.code}">✏️</button>`:''}
                  ${Auth.isAdmin()?`<button class="btn btn-outline btn-icon btn-sm" onclick="event.stopPropagation();AssetsModule.deleteAsset('${a.id}')" title="Eliminar" aria-label="Eliminar ${a.code}">🗑️</button>`:''}
                </div>
              </td>
            </tr>`;}).join('')}
          </tbody>
        </table>
      </div>
      ${pages>1?`<div class="assets-v2-pagination-footer"><div class="pagination assets-pagination" role="navigation" aria-label="Paginación de activos">${Array.from({length:pages},(_,i)=>`<button class="page-btn ${i+1===this.currentPage?'active':''}" ${i+1===this.currentPage?'aria-current="page"':''} aria-label="Ir a la página ${i+1}" onclick="AssetsModule.goPage(${i+1})">${i+1}</button>`).join('')}</div></div>`:''}
    </section>
    <aside class="card assets-v2-detail-panel" aria-label="Ficha del activo seleccionado">
      ${sel ? `
      <div class="assets-v2-panel-head">
        <h3>Ficha del Activo</h3>
        <span class="assets-v2-panel-code">${sel.code}</span>
      </div>
      <div class="assets-v2-panel-identity">
        <div class="assets-v2-panel-name">${sel.brand} ${sel.model}</div>
        <div class="assets-v2-panel-sub">${sel.type} · ${sel.year}</div>
        <div class="assets-v2-panel-status">${statusBadge(sel.status)}</div>
      </div>
      <div class="assets-v2-detail-section">
        ${[
          ['Placa',sel.plate||'—'],['Serie',sel.serial||'—'],['Ubicación',sel.location||'—'],
          ['Área',sel.area||'—'],['Código de localidad',sel.localidad||'—'],['Departamento',sel.departamento||'—'],
          ['Responsable',sel.responsible||'—'],['Usuario',sel.usuario||'—'],
          ['Kilometraje',sel.currentKm>0?fmtKm(sel.currentKm):'—'],['Horómetro',sel.currentHours>0?fmtHours(sel.currentHours):'—'],
          ['Inspección',sel.inspectionDate||'—']
        ].map(([l,v])=>`<div class="assets-v2-detail-item"><div class="assets-v2-detail-label">${l}</div><div class="assets-v2-detail-value">${v}</div></div>`).join('')}
      </div>
      <div class="assets-v2-detail-stats">
        <div class="assets-v2-detail-stat"><div class="assets-v2-detail-stat-val text-primary">${fmtCurrency(selTotalCost)}</div><div class="assets-v2-detail-stat-lbl">Costo Total</div></div>
        <div class="assets-v2-detail-stat"><div class="assets-v2-detail-stat-val text-danger">${selFaults}</div><div class="assets-v2-detail-stat-lbl">Fallas</div></div>
        <div class="assets-v2-detail-stat"><div class="assets-v2-detail-stat-val text-success">${sel.currentKm>0?fmtKm(sel.currentKm):fmtHours(sel.currentHours)}</div><div class="assets-v2-detail-stat-lbl">Medidor</div></div>
      </div>
      ${sel.notes?`<div class="assets-v2-detail-notes"><div class="assets-v2-detail-label">Observaciones</div><div class="assets-v2-detail-notes-text">${sel.notes}</div></div>`:''}
      <div class="assets-v2-detail-actions">
        <button class="btn btn-outline btn-sm" onclick="AssetsModule.viewDetail('${sel.id}')" aria-label="Ver detalle completo de ${sel.code}">👁️ Ver detalle completo</button>
        ${canEdit?`<button class="btn btn-primary btn-sm" onclick="AssetsModule.openModal('${sel.id}')" aria-label="Editar ${sel.code}">✏️ Editar activo</button>`:''}
      </div>
      ` : `
      <div class="assets-v2-panel-head"><h3>Ficha del Activo</h3></div>
      <div class="empty-state assets-v2-panel-empty"><div class="empty-icon" aria-hidden="true">🚛</div><h3>Sin activo seleccionado</h3><p>No hay activos para mostrar.</p></div>
      `}
    </aside>
    </div>`;
  },

  renderCards(data) {
    return `<div class="asset-cards-grid assets-card-grid assets-v2-cards-grid">${data.map(a=>`
    <div class="asset-card assets-v2-card">
      <div class="asset-card-header assets-v2-card-header">
        <div class="asset-type-icon" aria-hidden="true">${getAssetIcon(a.type)}</div>
        <div class="assets-card-heading">
          <div class="asset-code assets-card-code assets-v2-card-code">${a.code}</div>
          <div class="asset-name"><span class="assets-card-brand">${a.brand}</span> <span class="assets-card-model">${a.model}</span></div>
        </div>
        <div class="asset-card-status">${statusBadge(a.status)}</div>
      </div>
      <div class="asset-meta assets-card-meta assets-v2-card-meta">
        <div class="asset-meta-item"><div class="asset-meta-label">Tipo</div><div class="asset-meta-value">${a.type}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Año</div><div class="asset-meta-value">${a.year}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Placa</div><div class="asset-meta-value">${a.plate||'—'}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Ubicación</div><div class="asset-meta-value">${a.location||'—'}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Área</div><div class="asset-meta-value">${a.area||'—'}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Código de localidad</div><div class="asset-meta-value">${a.localidad||'—'}</div></div>
        <div class="asset-meta-item"><div class="asset-meta-label">Depto.</div><div class="asset-meta-value">${a.departamento||'—'}</div></div>
      </div>
      <div class="asset-card-footer assets-v2-card-footer">
        <div class="meter-info"><span aria-hidden="true">📍</span> ${a.responsible||'Sin responsable'}</div>
        <div class="meter-value assets-v2-card-meter">${a.currentKm>0?fmtKm(a.currentKm):a.currentHours>0?fmtHours(a.currentHours):'—'}</div>
      </div>
    </div>`).join('')}</div>`;
  },

  setFilter(key, val) {
    this.filter[key] = val;
    this.currentPage = 1;
    document.getElementById('assets-content').innerHTML = this.renderContent();
  },

  goPage(p) { this.currentPage = p; document.getElementById('assets-content').innerHTML = this.renderContent(); },

  toggleView() {
    this.view = this.view === 'table' ? 'cards' : 'table';
    const btnTable = document.getElementById('assets-view-table');
    const btnCards = document.getElementById('assets-view-cards');
    if (btnTable) btnTable.setAttribute('aria-pressed', this.view==='table' ? 'true' : 'false');
    if (btnCards) btnCards.setAttribute('aria-pressed', this.view==='cards' ? 'true' : 'false');
    document.getElementById('assets-content').innerHTML = this.renderContent();
  },

  selectAsset(id) {
    // V2 display-only selection: validate against real data, store in-memory hint,
    // refresh only #assets-content through the existing pipeline. No persistence,
    // no Supabase, no audit, no filter/pagination/modal change.
    const exists = DB.getAssets().some(a=>a.id===id);
    if (!exists) return;
    this.selectedAssetId = id;
    const host = document.getElementById('assets-content');
    if (host) host.innerHTML = this.renderContent();
  },

  openModal(id = null) {
    const asset = id ? DB.getAsset(id) : null;
    const title = asset ? `✏️ Editar Activo — ${asset.code}` : '➕ Nuevo Activo';
    const v = asset || { code:'',type:'Camión',brand:'',model:'',year:new Date().getFullYear(),plate:'',serial:'',location:'',responsible:'',usuario:'',area:'',localidad:'',departamento:'',status:'operativo',currentKm:0,currentHours:0,notes:'',inspectionDate:'' };

    showModal('asset-modal-placeholder', title, `
    <div class="assets-form">
    <h3 class="assets-form-group-title">Identificación</h3>
    <div class="form-grid assets-form-grid">
      <div class="form-group">
        <label class="form-label" for="af-code">Código de Activo *</label>
        <input class="form-control" id="af-code" value="${v.code}" placeholder="CAM-001" required aria-required="true" aria-describedby="af-code-error">
        <div class="form-error" id="af-code-error" aria-live="polite"></div>
      </div>
      <div class="form-group">
        <label class="form-label" for="af-type">Tipo de Equipo *</label>
        <select class="form-control" id="af-type" required aria-required="true" aria-describedby="af-type-error">
          ${['Motocicleta','Camioneta','Carro','Camión','Montacarga','Cabezal','Remolque','Tractor','Generador','Equipo Industrial'].map(t=>`<option ${v.type===t?'selected':''}>${t}</option>`).join('')}
        </select>
        <div class="form-error" id="af-type-error" aria-live="polite"></div>
      </div>
      <div class="form-group">
        <label class="form-label" for="af-brand">Marca *</label>
        <input class="form-control" id="af-brand" value="${v.brand}" placeholder="Freightliner" required aria-required="true" aria-describedby="af-brand-error">
        <div class="form-error" id="af-brand-error" aria-live="polite"></div>
      </div>
      <div class="form-group">
        <label class="form-label" for="af-model">Modelo *</label>
        <input class="form-control" id="af-model" value="${v.model}" placeholder="Cascadia" required aria-required="true" aria-describedby="af-model-error">
        <div class="form-error" id="af-model-error" aria-live="polite"></div>
      </div>
    </div>
    <h3 class="assets-form-group-title">Información técnica</h3>
    <div class="form-grid assets-form-grid">
      <div class="form-group">
        <label class="form-label" for="af-year">Año</label>
        <input class="form-control" type="number" id="af-year" value="${v.year}" min="1990" max="2030">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-plate">Placa</label>
        <input class="form-control" id="af-plate" value="${v.plate}" placeholder="P-1234-A">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-serial">Número de Serie</label>
        <input class="form-control" id="af-serial" value="${v.serial}" placeholder="VIN/Serial">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-inspection">Venc. Inspección Mec. y Gases</label>
        <input class="form-control" type="date" id="af-inspection" value="${v.inspectionDate||''}">
      </div>
    </div>
    <h3 class="assets-form-group-title">Asignación</h3>
    <div class="form-grid assets-form-grid">
      <div class="form-group">
        <label class="form-label" for="af-location">Ubicación / Planta</label>
        <input class="form-control" id="af-location" value="${v.location}" placeholder="Planta Norte">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-area">Área</label>
        <input class="form-control" id="af-area" value="${v.area||''}" placeholder="Área operativa">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-localidad">Código de localidad</label>
        <input class="form-control" id="af-localidad" value="${v.localidad||''}" placeholder="Código de localidad">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-departamento">Departamento</label>
        <input class="form-control" id="af-departamento" value="${v.departamento||''}" placeholder="Departamento">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-usuario">Usuario</label>
        <input class="form-control" id="af-usuario" value="${v.usuario||''}" placeholder="Usuario asignado">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-responsible">Responsable</label>
        <input class="form-control" id="af-responsible" value="${v.responsible}" placeholder="Nombre del responsable">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-status">Estado</label>
        <select class="form-control" id="af-status">
          <option value="operativo"     ${v.status==='operativo'?'selected':''}>✅ Operativo</option>
          <option value="mantenimiento" ${v.status==='mantenimiento'?'selected':''}>🔧 En Mantenimiento</option>
          <option value="fuera"         ${v.status==='fuera'?'selected':''}>🔴 Fuera de Servicio</option>
        </select>
      </div>
    </div>
    <h3 class="assets-form-group-title">Lecturas actuales</h3>
    <div class="form-grid assets-form-grid">
      <div class="form-group">
        <label class="form-label" for="af-km">Odómetro actual (km)</label>
        <input class="form-control" type="number" id="af-km" value="${v.currentKm||0}" min="0">
      </div>
      <div class="form-group">
        <label class="form-label" for="af-hours">Horómetro actual (hrs)</label>
        <input class="form-control" type="number" id="af-hours" value="${v.currentHours||0}" min="0">
      </div>
    </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="af-notes">Observaciones</label>
      <textarea class="form-control" id="af-notes" placeholder="Notas adicionales...">${v.notes||''}</textarea>
    </div>`,
    `<button class="btn btn-secondary" onclick="closeModal('asset-modal-placeholder')">Cancelar</button>
     <button class="btn btn-primary" onclick="AssetsModule.save('${id||''}')">💾 Guardar</button>`
    );

    // Limpieza de errores al corregir cada campo obligatorio
    const clearFieldError = (fid) => {
      const el = document.getElementById(fid);
      const errEl = document.getElementById(fid + '-error');
      if (el) el.removeAttribute('aria-invalid');
      if (errEl) { errEl.textContent = ''; errEl.style.display = 'none'; }
    };
    ['af-code','af-type','af-brand','af-model'].forEach(fid => {
      const el = document.getElementById(fid);
      if (!el) return;
      const handler = () => { if ((el.value || '').trim()) clearFieldError(fid); };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });
  },

          async save(id) {
    const get = sel => document.getElementById(sel)?.value?.trim();
    const code = get('af-code');
    const type = get('af-type');
    const brand = get('af-brand');
    const model = get('af-model');

    // Limpiar estado previo antes de revalidar
    ['af-code','af-type','af-brand','af-model'].forEach(fid => {
      const el = document.getElementById(fid);
      const errEl = document.getElementById(fid + '-error');
      if (el) el.removeAttribute('aria-invalid');
      if (errEl) { errEl.textContent = ''; errEl.style.display = 'none'; }
    });

    // Validate required fields
    const errors = [];
    if (!code) errors.push({ id: 'af-code', msg: 'El código del activo es obligatorio.' });
    if (!type) errors.push({ id: 'af-type', msg: 'El tipo de equipo es obligatorio.' });
    if (!brand) errors.push({ id: 'af-brand', msg: 'La marca es obligatoria.' });
    if (!model) errors.push({ id: 'af-model', msg: 'El modelo es obligatorio.' });

    if (errors.length > 0) {
      errors.forEach(e => {
        const el = document.getElementById(e.id);
        const errEl = document.getElementById(e.id + '-error');
        if (el) el.setAttribute('aria-invalid', 'true');
        if (errEl) {
          errEl.textContent = e.msg;
          errEl.style.display = 'block';
        }
      });
      // Focus first invalid field
      const firstInvalid = document.getElementById(errors[0].id);
      if (firstInvalid) firstInvalid.focus();
      showToast('Completa los campos obligatorios', 'error');
      return;
    }

    const data = {
      code, type: get('af-type'), brand: get('af-brand'), model: get('af-model'),
      year: parseInt(get('af-year')) || '',
      plate: get('af-plate'), serial: get('af-serial'),
      location: get('af-location'), responsible: get('af-responsible'), status: get('af-status'),
      area: get('af-area')||'', localidad: get('af-localidad')||'', departamento: get('af-departamento')||'',
      usuario: get('af-usuario')||'',
      currentKm: parseFloat(document.getElementById('af-km')?.value||0),
      currentHours: parseFloat(document.getElementById('af-hours')?.value||0),
      inspectionDate: get('af-inspection'),
      notes: document.getElementById('af-notes')?.value||'',
    };

    const session = Auth.getSession();
    const btn = document.getElementById('af-submit') || document.querySelector(`[onclick="AssetsModule.save('${id||''}')"]`);
    const originalText = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="btn-loader"></span> Guardando...';
    }

    try {
      if (id) {
        await DB.updateAsset(id, data);
        DB.addAudit({ user: session.name, action:'UPDATE', detail:`Activo actualizado: ${data.code}` });
        showToast(`Activo ${data.code} actualizado`,'success');
      } else {
        await DB.addAsset(data);
        DB.addAudit({ user: session.name, action:'CREATE', detail:`Nuevo activo: ${data.code}` });
        showToast(`Activo ${data.code} creado`,'success');
      }
      closeModal('asset-modal-placeholder');
      App.navigate('assets');
    } catch (e) {
      showToast(e.message || 'Error guardando activo', 'error');
      return;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalText;
      }
    }
  },

    async deleteAsset(id) {
    if (!Auth.isAdmin()) {
      showToast('Solo un administrador puede eliminar activos', 'error');
      return;
    }
    const a = DB.getAsset(id);
    if (!confirm(`¿Eliminar activo ${a?.code}? Esta acción no se puede deshacer.`)) return;
    
    // Cascade delete maintenance records
    const prev = DB.getPreventive().filter(p => p.assetId !== id);
    const corr = DB.getCorrective().filter(c => c.assetId !== id);
    DB.savePreventive(prev);
    DB.saveCorrective(corr);
    
    try {
      await DB.deleteAsset(id);
      DB.addAudit({ user: Auth.getSession()?.name||'', action:'DELETE', detail:`Activo eliminado: ${a?.code} y sus mantenimientos` });
      showToast('Activo y sus mantenimientos eliminados','success');
    } catch (e) {
      showToast(e.message || 'Error eliminando activo', 'error');
      return;
    }
    App.navigate('assets');
  },

  downloadTemplate() {
    if (!window.XLSX) { showToast('Librería de Excel no disponible', 'error'); return; }
    const headers = [
      'Código','Tipo','Marca','Modelo','Año','Placa','Número de Serie',
      'Ubicación','Área','Localidad','Departamento','Usuario',
      'Responsable','Estado','Kilometraje','Horómetro','Inspección (Fecha vencimiento)','Notas'
    ];
    const exampleRows = [
      ['VH-001','Camión','International','4300',2020,'P-1234','1HTSHAZT0AH000001','Planta Norte','Transporte','Ciudad Capital','Guatemala','juan.perez','Juan Pérez','operativo',15000,0,'2025-12-31','Ejemplo de camión'],
      ['MF-002','Montacarga','Toyota','8FBR15',2019,'','TYT1234567','Bodega Central','Logística','Escuintla','Escuintla','carlos.lopez','Carlos López','operativo',0,2500,'2025-06-30','Ejemplo de montacarga'],
      ['VH-003','Carro','Toyota','Hilux',2021,'P-5678','ABC123456789','Finca Sur','Agrícola','Retalhuleu','Retalhuleu','maria.garcia','María García','mantenimiento',8000,0,'2026-03-15','Ejemplo de vehículo'],
    ];
    const notes = [
      [],
      ['INSTRUCCIONES DE USO:'],
      ['- La columna Código es OBLIGATORIA.'],
      ['- Tipo: Camión, Montacarga, Cabezal, Remolque, Tractor, Carro, Camioneta, Motocicleta, Generador, Equipo Industrial'],
      ['- Estado: operativo, mantenimiento, fuera'],
      ['- La columna Inspección debe tener formato YYYY-MM-DD (ej: 2025-12-31)'],
      ['- Si usa Kilometraje, deje Horómetro en 0 y viceversa.'],
      ['- Los campos Área, Localidad y Departamento son usados en el Dashboard para filtrar indicadores.'],
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, ...exampleRows, [], ...notes]);
    ws['!cols'] = [
      {wch:12},{wch:16},{wch:14},{wch:16},{wch:6},{wch:12},{wch:22},
      {wch:16},{wch:14},{wch:14},{wch:16},{wch:16},
      {wch:18},{wch:14},{wch:14},{wch:12},{wch:26},{wch:30}
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Activos');
    XLSX.writeFile(wb, 'Plantilla_Importacion_Activos_ECOM.xlsx');
    showToast('Plantilla descargada correctamente', 'success');
  },

  importExcel(event) {
    if (!Auth.isAdmin()) {
      showToast('Solo un administrador puede importar activos', 'error');
      return;
    }
    const file = event.target.files[0];
    if (!file) return;

    const fileInput = document.getElementById('assets-import-file');
    if (fileInput) fileInput.disabled = true;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        if (workbook.SheetNames.length === 0) {
          throw new Error("El archivo no contiene hojas.");
        }
        
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { defval: null });

        if (json.length === 0) { 
          throw new Error('La primera hoja está vacía o tiene un formato incorrecto.'); 
        }

        const validTypes = ['Motocicleta','Camioneta','Carro','Camión','Montacarga','Cabezal','Remolque','Tractor','Generador','Equipo Industrial'];
        const validStatuses = ['operativo', 'mantenimiento', 'fuera'];
        
        const normalizeCode = value => String(value ?? '').trim().toUpperCase();

        const currentAssets = DB.getAssets();
        const codeMap = new Map();
        
        let ambiguousCodes = 0;
        currentAssets.forEach(a => {
          const c = normalizeCode(a.code);
          if (c) {
            if (codeMap.has(c)) {
               ambiguousCodes++;
            }
            codeMap.set(c, a);
          }
        });
        
        let processedRows = 0;
        let newCount = 0;
        let updateCount = 0;
        let errors = [];
        let internalDupes = 0;
        let batch = [];
        const seenCodes = new Set();
        
        for (let i = 0; i < json.length; i++) {
          const row = json[i];
          if (Object.values(row).every(v => v === null || v === '' || v === undefined)) continue;
          
          processedRows++;
          if (processedRows > 500) {
            throw new Error("El archivo excede el límite de 500 filas no vacías.");
          }
          
          const rawCode = row['Código'] ?? row['Codigo'] ?? row['CODE'];
          if (rawCode === undefined) {
             throw new Error("El encabezado 'Código' está ausente en el archivo.");
          }
          
          const code = normalizeCode(rawCode);
          if (!code) {
             errors.push(`Fila ${i+2}: Código vacío.`);
             continue;
          }
          
          if (seenCodes.has(code)) {
             internalDupes++;
             errors.push(`Fila ${i+2}: Código duplicado en el archivo.`);
             continue;
          }
          seenCodes.add(code);
          
          const rawType = String(row['Tipo'] ?? row['Type'] ?? '').trim();
          const matchedType = validTypes.find(t => t.toLowerCase() === rawType.toLowerCase());
          if (!matchedType) {
            errors.push(`Fila ${i+2}: Tipo desconocido.`);
            continue;
          }
          
          const rawStatus = String(row['Estado'] ?? row['Status'] ?? '').trim().toLowerCase();
          if (!validStatuses.includes(rawStatus)) {
            errors.push(`Fila ${i+2}: Status desconocido.`);
            continue;
          }

          const rawYear = row['Año'] ?? row['Year'];
          const year = rawYear !== null && rawYear !== '' ? parseInt(rawYear) : null;
          if (year !== null && (isNaN(year) || year < 1900 || year > 2100)) {
            errors.push(`Fila ${i+2}: Año inválido.`);
            continue;
          }
          
          const rawKm = row['Kilometraje'] ?? row['Km'];
          const km = rawKm !== null && rawKm !== '' && rawKm !== undefined ? parseFloat(rawKm) : null;
          if (km !== null && (isNaN(km) || km < 0)) {
            errors.push(`Fila ${i+2}: Kilometraje negativo.`);
            continue;
          }
          
          const rawHours = row['Horómetro'] ?? row['Hours'];
          const hours = rawHours !== null && rawHours !== '' && rawHours !== undefined ? parseFloat(rawHours) : null;
          if (hours !== null && (isNaN(hours) || hours < 0)) {
            errors.push(`Fila ${i+2}: Horas negativas.`);
            continue;
          }
          
          const rawDate = row['Inspección (Fecha vencimiento)'] ?? row['Inspección'] ?? row['InspectionDate'];
          if (rawDate !== null && rawDate !== '' && rawDate !== undefined) {
             const d = new Date(rawDate);
             if (isNaN(d.getTime())) {
                errors.push(`Fila ${i+2}: Fecha inválida.`);
                continue;
             }
          }

          const getValue = (val, existingVal, isNew) => {
            if (val === null || val === undefined || String(val).trim() === '') {
              return isNew ? '' : existingVal;
            }
            return String(val).trim();
          };
          const getNum = (val, existingVal, isNew) => {
             if (val === null || val === undefined || String(val).trim() === '') {
                return isNew ? 0 : existingVal;
             }
             return parseFloat(val);
          };

          const existingAsset = codeMap.get(code);
          const isNew = !existingAsset;
          
          if (isNew) {
            newCount++;
            batch.push({
              id: DB.newId(),
              code: code,
              type: matchedType,
              brand: getValue(row['Marca'] ?? row['Brand'], '', true),
              model: getValue(row['Modelo'] ?? row['Model'], '', true),
              year: year !== null ? year : new Date().getFullYear(),
              plate: getValue(row['Placa'] ?? row['Plate'], '', true),
              serial: getValue(row['Número de Serie'] ?? row['Serie'] ?? row['Serial'], '', true),
              location: getValue(row['Ubicación'] ?? row['Location'] ?? row['Planta'], '', true),
              area: getValue(row['Área'] ?? row['Area'], '', true),
              localidad: getValue(row['Localidad'], '', true),
              departamento: getValue(row['Departamento'], '', true),
              usuario: getValue(row['Usuario'], '', true),
              responsible: getValue(row['Responsable'] ?? row['Responsible'], '', true),
              status: rawStatus,
              currentKm: getNum(rawKm, 0, true),
              currentHours: getNum(rawHours, 0, true),
              inspectionDate: getValue(rawDate, '', true),
              notes: getValue(row['Notas'] ?? row['Notes'], '', true),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
          } else {
            updateCount++;
            batch.push({
              id: existingAsset.id,
              code: existingAsset.code,
              type: matchedType,
              brand: getValue(row['Marca'] ?? row['Brand'], existingAsset.brand, false),
              model: getValue(row['Modelo'] ?? row['Model'], existingAsset.model, false),
              year: year !== null ? year : existingAsset.year,
              plate: getValue(row['Placa'] ?? row['Plate'], existingAsset.plate, false),
              serial: getValue(row['Número de Serie'] ?? row['Serie'] ?? row['Serial'], existingAsset.serial, false),
              location: getValue(row['Ubicación'] ?? row['Location'] ?? row['Planta'], existingAsset.location, false),
              area: getValue(row['Área'] ?? row['Area'], existingAsset.area, false),
              localidad: getValue(row['Localidad'], existingAsset.localidad, false),
              departamento: getValue(row['Departamento'], existingAsset.departamento, false),
              usuario: getValue(row['Usuario'], existingAsset.usuario, false),
              responsible: getValue(row['Responsable'] ?? row['Responsible'], existingAsset.responsible, false),
              status: rawStatus,
              currentKm: getNum(rawKm, existingAsset.currentKm, false),
              currentHours: getNum(rawHours, existingAsset.currentHours, false),
              inspectionDate: getValue(rawDate, existingAsset.inspectionDate, false),
              notes: getValue(row['Notas'] ?? row['Notes'], existingAsset.notes, false),
              createdAt: existingAsset.createdAt,
              updatedAt: new Date().toISOString()
            });
          }
        }
        
        if (ambiguousCodes > 0) {
           errors.push(`Error crítico: Hay ${ambiguousCodes} conflictos ambiguos en la base de datos.`);
        }
        
        const hasBlockingErrors = errors.length > 0 || internalDupes > 0 || ambiguousCodes > 0;
        const expectedTotal = currentAssets.length + newCount;
        
        let warningHtml = workbook.SheetNames.length > 1 ? `<div class="alert alert-warning mb-12">Advertencia: El archivo tiene varias hojas. Solo se procesó "${firstSheetName}".</div>` : '';
        let errorsHtml = hasBlockingErrors ? `<div class="alert alert-danger mb-12"><strong>Errores bloqueantes (${errors.length}):</strong><ul style="margin-top:8px;margin-bottom:0;padding-left:20px;font-size:0.9em;max-height:100px;overflow-y:auto">` + errors.slice(0, 10).map(e => `<li>${e}</li>`).join('') + (errors.length > 10 ? `<li>...y ${errors.length - 10} más.</li>` : '') + `</ul></div>` : '';
        
        showModal('asset-modal-placeholder', 'Vista Previa de Importación', `
          ${warningHtml}
          ${errorsHtml}
          <div class="form-grid" style="gap:12px;margin-bottom:20px">
            <div><div class="form-label">Hoja Procesada</div><div class="fw-700">${firstSheetName}</div></div>
            <div><div class="form-label">Filas No Vacías</div><div class="fw-700">${processedRows}</div></div>
            <div><div class="form-label">Nuevos Activos</div><div class="fw-700 text-success">${newCount}</div></div>
            <div><div class="form-label">A Actualizar</div><div class="fw-700 text-primary">${updateCount}</div></div>
            <div><div class="form-label">Duplicados Archivo</div><div class="fw-700 ${internalDupes > 0 ? 'text-danger' : 'text-muted'}">${internalDupes}</div></div>
            <div><div class="form-label">Total Esperado</div><div class="fw-700">${expectedTotal}</div></div>
          </div>
          <div class="modal-actions" style="margin-top:20px">
            <button class="btn btn-secondary" onclick="if(document.getElementById('assets-import-file')) { document.getElementById('assets-import-file').disabled = false; document.getElementById('assets-import-file').value = ''; } closeModal('asset-modal-placeholder')">Cancelar</button>
            <button class="btn btn-primary" id="confirm-import-btn" ${hasBlockingErrors ? 'disabled' : ''}>Confirmar Importación</button>
          </div>
        `);
        
        if (!hasBlockingErrors) {
           document.getElementById('confirm-import-btn').onclick = async () => {
              const btn = document.getElementById('confirm-import-btn');
              btn.disabled = true;
              btn.textContent = 'Importando...';
              let persisted = false;
              try {
                await DB.bulkAddAssets(batch);
                persisted = true;
                await DB.loadOperationalData();
                DB.addAudit({ user:Auth.getSession()?.name||'', action:'IMPORT_ACTIVOS', detail:`Importación finalizada: nuevos ${newCount}, actualizados ${updateCount}, rechazados 0` });
                showToast(`Importación exitosa.`, 'success');
                document.getElementById('assets-content').innerHTML = this.renderContent();
                closeModal('asset-modal-placeholder');
              } catch (importErr) {
                if (!persisted) {
                  console.error('Error guardando importación:', importErr);
                  showToast('Error en la importación: ' + importErr.message + '. No se guardó ningún registro.', 'error');
                  btn.disabled = false;
                  btn.textContent = 'Confirmar Importación';
                } else {
                  // Éxito parcial: Supabase aceptó los registros pero la
                  // recarga autoritativa falló. Reconciliar la vista desde el
                  // lote conocido, registrar el intento único de auditoría y
                  // NO invitar a un reintento ciego (generaría duplicados).
                  try { DB.reconcileImportedAssets(batch); } catch {}
                  try { document.getElementById('assets-content').innerHTML = this.renderContent(); } catch {}
                  try { DB.addAudit({ user:Auth.getSession()?.name||'', action:'IMPORT_ACTIVOS', detail:`Importación finalizada: nuevos ${newCount}, actualizados ${updateCount}, rechazados 0` }); } catch {}
                  console.warn('Importación parcialmente aplicada (upsert OK, recarga fallida):', importErr);
                  showToast('Los datos se guardaron en Supabase, pero la vista no pudo actualizarse. Recargue la aplicación y verifique antes de reintentar. No vuelva a confirmar este archivo.', 'warning');
                  btn.disabled = true;
                  btn.textContent = 'Guardado parcial — recargue la página';
                }
              } finally {
                if (fileInput) { fileInput.disabled = false; fileInput.value = ''; }
              }
            };
        }
      } catch (err) {
        console.error('Error preparando excel:', err);
        showToast('Error procesando el archivo: ' + err.message, 'error');
        if (fileInput) { fileInput.disabled = false; fileInput.value = ''; }
      }
    };
    reader.readAsArrayBuffer(file);
  },

  viewDetail(id) {
    const a = DB.getAsset(id);
    if (!a) return;
    const prevMaint = DB.getPreventive().filter(p=>p.assetId===id).slice(0,3);
    const corrMaint = DB.getCorrective().filter(c=>c.assetId===id).slice(0,3);
    const totalCost = [
      ...DB.getPreventive().filter(p=>p.assetId===id),
      ...DB.getCorrective().filter(c=>c.assetId===id)
    ].reduce((s,r)=>s+(parseFloat(r.cost||r.totalCost)||0),0);
    const faults    = DB.getCorrective().filter(c=>c.assetId===id).length;

    showModal('asset-modal-placeholder', `<span aria-hidden="true">${getAssetIcon(a.type)}</span> ${a.code} — ${a.brand} ${a.model}`, `
    <div class="assets-detail">
    <div class="assets-detail-badges"><span class="assets-count-badge">${a.code}</span></div>
    <div class="form-grid assets-detail-grid">
      ${[
        ['Código',a.code],['Tipo',a.type],['Marca',a.brand],['Modelo',a.model],['Año',a.year],
        ['Placa',a.plate||'—'],['Serie',a.serial||'—'],['Ubicación',a.location||'—'],
        ['Área',a.area||'—'],['Localidad',a.localidad||'—'],['Departamento',a.departamento||'—'],
        ['Usuario',a.usuario||'—'],['Responsable',a.responsible||'—'],['Estado',a.status]
      ].map(([l,v])=>`
      <div class="assets-detail-item"><div class="form-label">${l}</div><div class="fw-700">${l==='Estado'?statusBadge(v):v}</div></div>`).join('')}
    </div>
    <div class="divider"></div>
    <div class="grid-3 mb-16 assets-detail-stats">
      <div class="card assets-detail-stat">
        <div class="stat-number text-primary">${fmtCurrency(totalCost)}</div>
        <div class="text-sm text-muted">Costo Total</div>
      </div>
      <div class="card assets-detail-stat">
        <div class="stat-number text-danger">${faults}</div>
        <div class="text-sm text-muted">Fallas Registradas</div>
      </div>
      <div class="card assets-detail-stat">
        <div class="stat-number text-success">${a.currentKm>0?fmtKm(a.currentKm):fmtHours(a.currentHours)}</div>
        <div class="text-sm text-muted">Medidor Actual</div>
      </div>
    </div>
    ${a.notes?`<div class="card assets-detail-notes"><div class="text-sm text-muted">Observaciones</div><div class="assets-detail-notes-text">${a.notes}</div></div>`:''}
    </div>
    `, `<button class="btn btn-secondary" onclick="closeModal('asset-modal-placeholder')">Cerrar</button>
        <button class="btn btn-primary" onclick="closeModal('asset-modal-placeholder');AssetsModule.openModal('${id}')">✏️ Editar</button>`, 'modal-lg');
  },
};
