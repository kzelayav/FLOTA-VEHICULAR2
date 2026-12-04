/* ====================================================
   REPORTS MODULE
   ==================================================== */

const ReportsModule = {
  filter: { dateFrom:'', dateTo:'', plant:'', locality:'', type:'', responsible:'', status:'', asset:'', costMonth:'' },
  reportType: 'assets',

  render() {
    const assetsTotal = DB.getAssets().length;
    const prevTotal = DB.getPreventive().length;
    const corrTotal = DB.getCorrective().length;
    const badgeText = this.reportType==='assets' ? `${assetsTotal} activos registrados`
      : this.reportType==='preventive' ? `${prevTotal} registros preventivos`
      : this.reportType==='corrective' ? `${corrTotal} registros correctivos`
      : 'Indicadores globales';
    const tabs = [
      ['assets','🚛 Activos',`${assetsTotal}`],
      ['preventive','🔧 Mantenimiento Preventivo',`${prevTotal}`],
      ['corrective','⚠️ Correctivo',`${corrTotal}`],
      ['kpis','📊 KPIs','Global'],
    ];
    return `
    <div class="page-header reports-v2-header">
      <div class="page-header-left">
        <div class="reports-v2-title-row">
          <h2>📄 Reportes</h2>
          <span class="reports-v2-count-badge">${badgeText}</span>
        </div>
        <p>Generación y exportación de reportes de la flota</p>
      </div>
    </div>

    <!-- Report type selector -->
    <div class="reports-v2-tabs mb-16" role="tablist" aria-label="Categorías de reportes">
      ${tabs.map(([id,label,count])=>`<button role="tab" aria-selected="${this.reportType===id}" class="reports-v2-tab ${this.reportType===id?'active':''}" onclick="ReportsModule.setType('${id}')">${label} <span class="reports-v2-tab-count">${count}</span></button>`).join('')}
    </div>

    <!-- KPI region (filled by renderPreview; KPI cards render before filters) -->
    <div id="reports-v2-kpi-region"></div>

    ${this.reportType==='kpis' ? `
    <!-- Export-only footer: KPIs category renders no filter surface -->
    <div class="card mb-16 reports-v2-filter-card reports-v2-exportonly">
      <div class="reports-v2-filter-hint text-sm text-muted">${this._filterHintText()}</div>
      <div class="flex-between mt-8 reports-v2-filter-footer" style="gap:10px">
        <div class="text-sm text-muted reports-v2-result-count" role="status" id="rep-count"></div>
        <div class="reports-v2-export-actions" style="display:flex;gap:10px">
          <button class="btn btn-secondary" onclick="ReportsModule.exportExcel()">📥 Exportar Excel</button>
          <button class="btn btn-primary" onclick="ReportsModule.exportPDF()">📄 Exportar PDF</button>
        </div>
      </div>
    </div>` : `
    <!-- Filters: only controls with real effect for the active category are rendered -->
    <div class="card mb-16 reports-v2-filter-card reports-v2-filter-card--${this.reportType}">
      <div class="card-header reports-v2-filter-header">
        <div class="card-title">🔍 Filtros del Reporte</div>
        <button type="button" class="btn btn-outline btn-sm" onclick="ReportsModule.clearFilters()">✖ Limpiar filtros</button>
      </div>
      <div class="form-grid reports-v2-filter-grid reports-v2-filter-grid--${this.reportType}">
        ${(this.reportType==='assets' || this.reportType==='preventive' || this.reportType==='corrective') ? `
        <div class="form-group">
        <label class="form-label" for="rf-asset">Activo (búsqueda)</label>
        <input class="form-control" id="rf-asset" list="rf-assets-list" placeholder="Código, placa, marca o modelo..." value="${this.filter.asset}" oninput="ReportsModule.setFilter('asset',this.value)">
        <datalist id="rf-assets-list">
          ${DB.getAssets().map(a=>`<option value="${a.code}">${[a.plate,a.brand,a.model].filter(Boolean).join(' · ')||a.code}</option>`).join('')}
        </datalist>
      </div>` : ''}
        ${(this.reportType==='assets' || this.reportType==='preventive' || this.reportType==='corrective') ? `
      <div class="form-group">
        <label class="form-label" for="rf-plant">Planta</label>
        <select class="form-control" id="rf-plant" onchange="ReportsModule.setFilter('plant',this.value)">
            <option value="">Todas las plantas</option>
            ${['Planta Norte','Planta Sur','Bodega Central','Finca Sur'].map(p=>`<option ${this.filter.plant===p?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>` : ''}
        ${this.reportType==='assets' ? `
        <div class="form-group">
          <label class="form-label" for="rf-locality">Código de localidad</label>
          <select class="form-control" id="rf-locality" onchange="ReportsModule.setFilter('locality',this.value)">
            <option value="">Todos los códigos de localidad</option>
            ${this._localityOptions().map(l=>`<option value="${l}" ${this.filter.locality===l?'selected':''}>${l}</option>`).join('')}
          </select>
        </div>` : ''}
        ${this.reportType==='assets' ? `
        <div class="form-group">
          <label class="form-label" for="rf-type">Tipo de Equipo</label>
          <select class="form-control" id="rf-type" onchange="ReportsModule.setFilter('type',this.value)">
            <option value="">Todos los tipos</option>
            ${['Camión','Camioneta','Carro','Motocicleta','Montacarga','Cabezal','Remolque','Tractor','Generador','Equipo Industrial'].map(t=>`<option ${this.filter.type===t?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>` : ''}
        ${(this.reportType==='assets' || this.reportType==='corrective') ? `
        <div class="form-group">
          <label class="form-label" for="rf-status">Estado</label>
          <select class="form-control" id="rf-status" onchange="ReportsModule.setFilter('status',this.value)">
            <option value="">Todos</option>
            <option value="operativo" ${this.filter.status==='operativo'?'selected':''}>Operativo</option>
            <option value="mantenimiento" ${this.filter.status==='mantenimiento'?'selected':''}>Mantenimiento</option>
            <option value="fuera" ${this.filter.status==='fuera'?'selected':''}>Fuera de Servicio</option>
            <option value="done" ${this.filter.status==='done'?'selected':''}>Completado</option>
            <option value="overdue" ${this.filter.status==='overdue'?'selected':''}>Vencido</option>
          </select>
        </div>` : ''}
        ${this.reportType==='assets' ? `
        <div class="form-group">
          <label class="form-label" for="rf-resp">Responsable</label>
          <input class="form-control" id="rf-resp" placeholder="Nombre..." value="${this.filter.responsible}" onchange="ReportsModule.setFilter('responsible',this.value)">
        </div>` : ''}
        ${this.reportType==='assets' ? `
        <div class="form-group">
          <label class="form-label" for="rf-cost-month">Período de Costos</label>
          <select class="form-control" id="rf-cost-month" onchange="ReportsModule.setFilter('costMonth',this.value)">
            <option value="">Total histórico</option>
            ${this._costMonthOptions().map(m=>`<option value="${m}" ${this.filter.costMonth===m?'selected':''}>${this._costMonthLabel(m)}</option>`).join('')}
          </select>
        </div>` : ''}
        ${(this.reportType==='preventive' || this.reportType==='corrective') ? `
        <div class="form-group">
          <label class="form-label" for="rf-from">Fecha Desde</label>
          <input class="form-control" type="date" id="rf-from" value="${this.filter.dateFrom}" onchange="ReportsModule.setFilter('dateFrom',this.value)">
        </div>
        <div class="form-group">
          <label class="form-label" for="rf-to">Fecha Hasta</label>
          <input class="form-control" type="date" id="rf-to" value="${this.filter.dateTo}" onchange="ReportsModule.setFilter('dateTo',this.value)">
        </div>` : ''}
      </div>
      ${this.reportType === 'assets' ? `<div class="text-sm text-muted" style="margin-top:8px">Código de localidad: código operativo del activo. Ubicación indica la ciudad o sede.</div>` : ''}
      <div class="reports-v2-filter-hint text-sm text-muted" id="rep-filter-hint">${this._filterHintText()}</div>
      <div class="flex-between mt-8 reports-v2-filter-footer" style="gap:10px">
        <div class="text-sm text-muted reports-v2-result-count" role="status" id="rep-count"></div>
        <div class="reports-v2-export-actions" style="display:flex;gap:10px">
          <button class="btn btn-secondary" onclick="ReportsModule.exportExcel()">📥 Exportar Excel</button>
          <button class="btn btn-primary" onclick="ReportsModule.exportPDF()">📄 Exportar PDF</button>
        </div>
      </div>
      ${this.reportType === 'assets' ? `<div class="text-sm text-muted" style="margin-top:8px">El Excel incluye Reporte, Criterios y Desglose Mensual por activo.</div>` : ''}
    </div>

    <!-- Report preview -->
    <div class="card reports-v2-preview" id="report-preview"></div>`}`;
  },

  setType(type) {
    this.reportType = type;
    App.navigate('reports');
  },

  setFilter(key, val) {
    this.filter[key] = val;
    this.renderPreview();
  },

  init() {
    this.renderPreview();
  },

  clearFilters() {
    this.filter = { dateFrom:'', dateTo:'', plant:'', locality:'', type:'', responsible:'', status:'', asset:'', costMonth:'' };
    if (typeof App !== 'undefined' && App && typeof App.navigate === 'function') {
      App.navigate('reports');
    } else {
      const container = document.getElementById('page-container');
      if (container) {
        container.innerHTML = this.render();
        this.init();
      } else {
        this.renderPreview();
      }
    }
  },

  _normalizeLocality(value) {
    return typeof value === 'string' ? value.trim().toLowerCase() : '';
  },

  _localityOptions() {
    const byKey = new Map();
    DB.getAssets().forEach(a => {
      const raw = a && typeof a.localidad === 'string' ? a.localidad.trim() : '';
      if (!raw) return;
      const key = raw.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, raw);
    });
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  },

  _localityLabel(locality = this.filter.locality) {
    const value = typeof locality === 'string' ? locality.trim() : '';
    return value || 'Todos los códigos de localidad';
  },

  _filterHintText() {
    const hints = {
      assets: 'Filtros disponibles para activos',
      preventive: 'Fechas, activo y planta aplican al reporte preventivo',
      corrective: 'Fechas, activo, planta y estado aplican al reporte correctivo',
      kpis: 'Indicadores globales no afectados por los filtros',
    };
    const criteria = this.reportType==='assets'
      ? ` · Código de localidad: ${this._localityLabel()} · Período de Costos: ${this._costMonthLabel(this.filter.costMonth)}`
      : '';
    return `${hints[this.reportType]||''}${criteria}`;
  },

  _costMonthOptions() {
    const months = new Set();
    const addDate = (d) => {
      if (!d || typeof d !== 'string') return;
      const parsed = DB._parseLocalDate ? DB._parseLocalDate(d) : null;
      if (!parsed) return;
      months.add(`${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`);
    };
    DB.getPreventive().forEach(p => addDate(p.lastDoneDate));
    DB.getCorrective().forEach(c => addDate(c.repairDate));
    return [...months].sort().reverse();
  },

  _costMonthLabel(costMonth) {
    if (!costMonth) return 'Total histórico';
    const m = /^(\d{4})-(\d{2})$/.exec(String(costMonth).trim());
    if (!m) return 'Total histórico';
    const names = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const idx = parseInt(m[2], 10) - 1;
    const year = parseInt(m[1], 10);
    if (year < 1900 || year > 2100 || idx < 0 || idx > 11) return 'Total histórico';
    return `${names[idx]} ${year}`;
  },

  _costMonthRange(costMonth) {
    const m = /^(\d{4})-(\d{2})$/.exec(typeof costMonth === 'string' ? costMonth.trim() : '');
    if (!m) return null;
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    if (year < 1900 || year > 2100 || month < 1 || month > 12) return null;
    return {
      year,
      month,
      start: new Date(year, month - 1, 1),
      end: new Date(year, month, 1),
    };
  },

  _financialDateFor(record) {
    if (!record) return '';
    return record.tipo === 'correctivo'
      ? (record.repairDate || '')
      : (record.lastDoneDate || '');
  },

  _assetMaintenanceCostMap(costMonth) {
    const assets = DB.getAssets();
    const byId = new Map();
    const byCode = new Map();
    assets.forEach(a => {
      if (a && a.id) byId.set(String(a.id), a);
      if (a && a.code && typeof a.code === 'string') {
        const k = a.code.trim().toLowerCase();
        if (k && !byCode.has(k)) byCode.set(k, a);
      }
    });
    const map = new Map();
    assets.forEach(a => {
      if (a && a.id) map.set(String(a.id), { preventiveCost: 0, correctiveCost: 0, totalMaintenanceCost: 0 });
    });
    const isHistorical = !costMonth;
    const range = isHistorical ? null : this._costMonthRange(costMonth);
    if (!isHistorical && !range) return map;
    const inMonth = (dateStr) => {
      if (!dateStr || typeof dateStr !== 'string') return false;
      const d = DB._parseLocalDate(dateStr.trim());
      if (!d) return false;
      return d >= range.start && d < range.end;
    };
    const resolveAsset = (r) => {
      if (r && r.assetId && byId.has(String(r.assetId))) return byId.get(String(r.assetId));
      const code = r && typeof r.assetCode === 'string' ? r.assetCode.trim().toLowerCase() : '';
      if (code && byCode.has(code)) return byCode.get(code);
      return null;
    };
    DB.getPreventive().forEach(p => {
      const a = resolveAsset(p);
      if (!a || !map.has(String(a.id))) return;
      if (!isHistorical && !inMonth(this._financialDateFor(p))) return;
      const ev = DB.getMaintenanceCost(p);
      const v = ev && ev.isIncluded ? ev.value : 0;
      if (!Number.isFinite(v)) return;
      const e = map.get(String(a.id));
      e.preventiveCost += v;
      e.totalMaintenanceCost += v;
    });
    DB.getCorrective().forEach(c => {
      const a = resolveAsset(c);
      if (!a || !map.has(String(a.id))) return;
      if (!isHistorical && !inMonth(this._financialDateFor(c))) return;
      const ev = DB.getMaintenanceCost(c);
      const v = ev && ev.isIncluded ? ev.value : 0;
      if (!Number.isFinite(v)) return;
      const e = map.get(String(a.id));
      e.correctiveCost += v;
      e.totalMaintenanceCost += v;
    });
    return map;
  },

  getFilteredData() {
    const f = this.filter;
    const filterByDate = (items, field) => {
      let data = items;
      if (f.dateFrom) data = data.filter(i => (i[field]||'') >= f.dateFrom);
      if (f.dateTo)   data = data.filter(i => (i[field]||'') <= f.dateTo);
      return data;
    };

    switch (this.reportType) {
      case 'assets': {
        let data = DB.getAssets();
        if (f.type)    data = data.filter(a=>a.type===f.type);
        if (f.status)  data = data.filter(a=>a.status===f.status);
        if (f.plant)   data = data.filter(a=>a.location===f.plant);
        if (f.locality) {
          const locality = this._normalizeLocality(f.locality);
          data = data.filter(a => this._normalizeLocality(a.localidad) === locality);
        }
        if (f.responsible) data = data.filter(a=>a.responsible?.toLowerCase().includes(f.responsible.toLowerCase()));
        if (f.asset) {
          const q = f.asset.toLowerCase();
          data = data.filter(a=>[a.code,a.plate,a.brand,a.model,a.type].filter(Boolean).some(v=>v.toLowerCase().includes(q)) || `${a.code} ${a.plate||''}`.toLowerCase().includes(q));
        }
        return data;
      }
      case 'preventive': {
        let data = filterByDate(DB.getPreventive(), 'lastDoneDate');
        if (f.plant)  data = data.filter(p=>p.plant===f.plant);
        if (f.asset)  data = data.filter(p=>(p.assetCode||'').toLowerCase().includes(f.asset.toLowerCase()));
        return data;
      }
      case 'corrective': {
        let data = filterByDate(DB.getCorrective(), 'failureDate');
        if (f.status) data = data.filter(c=>c.status===f.status);
        if (f.plant)  data = data.filter(c=>c.plant===f.plant);
        if (f.asset)  data = data.filter(c=>(c.assetCode||'').toLowerCase().includes(f.asset.toLowerCase()));
        return data;
      }
      case 'kpis': return [DB.calcKPIs()];
      default: return [];
    }
  },

  renderPreview() {
    const data = this.getFilteredData();
    const countEl = document.getElementById('rep-count');
    if (countEl) countEl.textContent = this.reportType==='kpis'
      ? 'Indicadores globales (sin filtros aplicados)'
      : `${data.length} registro${data.length===1?'':'s'} encontrado${data.length===1?'':'s'}`;
    const hintEl = document.getElementById('rep-filter-hint');
    if (hintEl) hintEl.textContent = this._filterHintText();

    const modeOf = (items) => {
      const counts = {};
      items.forEach(v => { const t = (v||'').trim(); if (t) counts[t] = (counts[t]||0)+1; });
      const entries = Object.entries(counts).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0));
      return entries.length ? entries[0] : null;
    };
    const distinctCodes = (items) => [...new Set(items.map(i=>i.assetCode).filter(Boolean))].length;

    let html = '';
    let kpiHtml = '';
    switch(this.reportType) {
      case 'assets': {
        const op = data.filter(a=>a.status==='operativo').length;
        const mnt = data.filter(a=>a.status==='mantenimiento').length;
        const out = data.filter(a=>a.status==='fuera').length;
        kpiHtml = `<div class="reports-v2-kpi-grid">${[
          ['Total de Activos',data.length,'registros filtrados','reports-v2-kpi--brand','🗂️'],
          ['Operativos',op,'registros filtrados','reports-v2-kpi--success','✅'],
          ['En Mantenimiento',mnt,'registros filtrados','reports-v2-kpi--warning','🔧'],
          ['Fuera de Servicio',out,'registros filtrados','reports-v2-kpi--danger','🔴'],
        ].map(([l,v,c,m,i])=>`<div class="reports-v2-kpi ${m}"><div class="reports-v2-kpi-icon" aria-hidden="true">${i}</div><div class="reports-v2-kpi-value">${v}</div><div class="reports-v2-kpi-label">${l}</div><div class="reports-v2-kpi-context">${c}</div></div>`).join('')}</div>`;
        const costMap = this._assetMaintenanceCostMap(this.filter.costMonth);
        html = `<div class="reports-v2-table-wrap reports-v2-table--assets">` + this.tableHTML(['Código','Tipo','Marca','Modelo','Año','Placa','Ubicación','Código de localidad','Estado','Medidor','Gasto de Mantenimiento'],
          data.map(a=>{ const e = costMap.get(String(a.id)); const v = e ? e.totalMaintenanceCost : 0; const h = DB.fmtCurrency(v); return [a.code,a.type,a.brand,a.model,a.year,a.plate||'—',a.location||'—',a.localidad||'—',a.status,a.currentKm>0?fmtKm(a.currentKm):fmtHours(a.currentHours),{t:`Gasto de Mantenimiento: ${h}`,h,c:'reports-v2-cost'}]; })) + `</div>`;
        break;
      }
      case 'preventive': {
        const prevCost = data.reduce((s,p)=>s+(parseFloat(p.cost)||0),0);
        const prevAssets = distinctCodes(data);
        const freqTop = modeOf(data.map(p=>p.type));
        kpiHtml = `<div class="reports-v2-kpi-grid">${[
          ['Registros Preventivos',data.length,'registros filtrados','reports-v2-kpi--brand','📋'],
          ['Costo Preventivo',DB.fmtCurrency(prevCost),'suma de costos','reports-v2-kpi--success','💰'],
          ['Activos Atendidos',prevAssets,'códigos distintos','reports-v2-kpi--info','🚛'],
          ['Servicio Frecuente',freqTop?freqTop[0]:'Sin datos',freqTop?`${freqTop[1]} ocurrencias`:'sin registros','reports-v2-kpi--warning','🔧'],
        ].map(([l,v,c,m,i])=>`<div class="reports-v2-kpi ${m}"><div class="reports-v2-kpi-icon" aria-hidden="true">${i}</div><div class="reports-v2-kpi-value">${v}</div><div class="reports-v2-kpi-label">${l}</div><div class="reports-v2-kpi-context">${c}</div></div>`).join('')}</div>`;
        html = `<div class="reports-v2-table-wrap reports-v2-table--preventive">` + this.tableHTML(['Activo','Servicio','Fecha','Medidor','Costo','Técnico','No. Factura / Comprobante','Observaciones','Acciones'],
          data.map(p=>[p.assetCode,p.type,fmtDate(p.lastDoneDate),p.lastDoneKm?fmtKm(p.lastDoneKm):fmtHours(p.lastDoneHours),DB.fmtCurrency(p.cost||0),p.techName||'—',this._invoiceCell(p.invoiceNumber),{t:p.observations||'—',h:p.observations||'—',c:'reports-v2-obs'},
          Auth.canDelete('maintenance') ? `<button class="btn btn-outline btn-icon btn-sm text-danger" style="border-color:var(--danger)" onclick="ReportsModule.deletePreventive('${p.id}')" title="Eliminar registro" aria-label="Eliminar registro preventivo de ${p.assetCode||'activo'}">🗑️</button>` : ''])) + `</div>`;
        break;
      }
      case 'corrective': {
        const corrCost = data.reduce((s,c)=>s+(parseFloat(c.laborCost)||0)+(parseFloat(c.partsCost)||0),0);
        const corrAssets = distinctCodes(data);
        const catTop = modeOf(data.map(c=>c.failureCategory));
        kpiHtml = `<div class="reports-v2-kpi-grid">${[
          ['Registros Correctivos',data.length,'registros filtrados','reports-v2-kpi--danger','📋'],
          ['Costo Correctivo',DB.fmtCurrency(corrCost),'mano de obra más repuestos','reports-v2-kpi--warning','💰'],
          ['Activos con Correctivos',corrAssets,'códigos distintos','reports-v2-kpi--info','🚛'],
          ['Categoría Frecuente',catTop?catTop[0]:'Sin datos',catTop?`${catTop[1]} ocurrencias`:'sin registros','reports-v2-kpi--brand','🏷️'],
        ].map(([l,v,c,m,i])=>`<div class="reports-v2-kpi ${m}"><div class="reports-v2-kpi-icon" aria-hidden="true">${i}</div><div class="reports-v2-kpi-value">${v}</div><div class="reports-v2-kpi-label">${l}</div><div class="reports-v2-kpi-context">${c}</div></div>`).join('')}</div>`;
        html = `<div class="reports-v2-table-wrap reports-v2-table--corrective">` + this.tableHTML(['Activo','Fecha','Categoría','Tiempo Muerto','Proveedor','No. Factura / Comprobante','Observaciones','Costo Total','Acciones'],
          data.map(c=>[c.assetCode,fmtDate(c.failureDate),c.failureCategory||'—',fmtHours(c.downtimeHours),c.provider||'—',this._invoiceCell(c.invoiceNumber),{t:c.description||'—',h:c.description||'—',c:'reports-v2-obs'},DB.fmtCurrency((c.laborCost||0)+(c.partsCost||0)),
          Auth.canDelete('maintenance') ? `<button class="btn btn-outline btn-icon btn-sm text-danger" style="border-color:var(--danger)" onclick="ReportsModule.deleteCorrective('${c.id}')" title="Eliminar registro" aria-label="Eliminar registro correctivo de ${c.assetCode||'activo'}">🗑️</button>` : ''])) + `</div>`;
        break;
      }
      case 'kpis':
        const kpis = data[0]||{};
        const cur = DB.getCurrencySymbol(DB.getSettings().currency);
        kpiHtml = `<div class="reports-v2-kpis-global">Indicadores globales (sin filtros aplicados)</div>
        <div class="reports-v2-kpi-grid reports-v2-kpi-grid--global">
          ${[
            ['Disponibilidad',`${kpis.disponibilidad}%`],
            ['MTBF',`${fmtNumber(kpis.mtbf,0)} hrs`],
            ['MTTR',fmtHours(kpis.mttr)],
            ['Gasto Mensual',DB.fmtCurrency(kpis.monthCost)],
            ['Gasto Anual',DB.fmtCurrency(kpis.yearCost)],
            ['% Preventivo',`${kpis.preventPct}%`],
            ['Mantenimientos Vencidos',kpis.overdue],
            ['Equipos Operativos',kpis.operativeAssets],
            ['Costo/Hora',`${cur} ${kpis.costPerHr}`],
          ].map(([l,v])=>`<div class="reports-v2-kpi"><div class="reports-v2-kpi-value">${v}</div><div class="reports-v2-kpi-label">${l}</div></div>`).join('')}
        </div>`;
        html = '';
        break;
    }
    const kpiHost = document.getElementById('reports-v2-kpi-region');
    if (kpiHost) kpiHost.innerHTML = kpiHtml;
    const el = document.getElementById('report-preview');
    if (!el) return;
    el.innerHTML = html || '<div class="empty-state reports-v2-empty"><div class="empty-icon" aria-hidden="true">📄</div><h3>Sin datos</h3></div>';
  },

  tableHTML(headers, rows) {
    if (rows.length === 0) return '<div class="empty-state reports-v2-empty"><div class="empty-icon" aria-hidden="true">📋</div><h3>Sin datos con los filtros aplicados</h3></div>';
    // Cells may be plain strings (wrapped exactly as before) or {t:title,h:html,c:class}
    // descriptors used for the verified Observaciones and invoice cells.
    return `
    <div class="table-wrapper reports-v2-table-shell">
      <table class="reports-v2-table">
        <thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r=>`<tr>${r.map(c=>{
          if (c && typeof c==='object') return `<td${c.c?` class="${c.c}"`:''}${c.t?` title="${c.t}"`:''}>${c.h||'—'}</td>`;
          return `<td>${c||'—'}</td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
  },

      async deletePreventive(id) {
    if (!Auth.canDelete('maintenance')) {
      showToast('No tiene permiso para eliminar mantenimientos', 'error');
      return;
    }
    if (!confirm('¿Eliminar este registro de mantenimiento preventivo? Esta acción no se puede deshacer.')) return;
    try {
      await DB.deletePreventive(id);
      DB.addAudit({ user:Auth.getSession()?.name||'', action:'DELETE', detail:'Mantenimiento preventivo eliminado desde reportes' });
      showToast('Registro eliminado exitosamente', 'success');
      this.renderPreview();
    } catch (e) {
      showToast(e.message || 'Error eliminando mantenimiento', 'error');
      return;
    }
  },

      async deleteCorrective(id) {
    if (!Auth.canDelete('maintenance')) {
      showToast('No tiene permiso para eliminar mantenimientos', 'error');
      return;
    }
    if (!confirm('¿Eliminar este registro de falla correctiva? Esta acción no se puede deshacer.')) return;
    try {
      await DB.deleteCorrective(id);
      DB.addAudit({ user:Auth.getSession()?.name||'', action:'DELETE', detail:'Correctivo eliminado desde reportes' });
      showToast('Registro eliminado exitosamente', 'success');
      this.renderPreview();
    } catch (e) {
      showToast(e.message || 'Error eliminando correctivo', 'error');
      return;
    }
  },

  _assetExportCriteria(data, costMap) {
    const totalCost = data.reduce((sum, a) => {
      const entry = costMap && costMap.get(String(a.id));
      const value = entry && Number.isFinite(entry.totalMaintenanceCost) ? entry.totalMaintenanceCost : 0;
      return sum + value;
    }, 0);
    return {
      locality: this._localityLabel(),
      period: this._costMonthLabel(this.filter.costMonth),
      records: data.length,
      totalCost,
    };
  },

  _assetMonthlyBreakdownRows(data) {
    const allowed = new Set((data || []).map(a => String(a && a.id)));
    const byId = new Map((data || []).map(a => [String(a && a.id), a]));
    const byCode = new Map();
    (data || []).forEach(a => {
      if (a && typeof a.code === 'string') {
        const key = a.code.trim().toLowerCase();
        if (key && !byCode.has(key)) byCode.set(key, a);
      }
    });
    const resolveAsset = (record) => {
      if (record && record.assetId !== undefined && record.assetId !== null && byId.has(String(record.assetId))) {
        return byId.get(String(record.assetId));
      }
      const code = record && typeof record.assetCode === 'string' ? record.assetCode.trim().toLowerCase() : '';
      if (code && byCode.has(code)) return byCode.get(code);
      return null;
    };
    const range = this.filter.costMonth ? this._costMonthRange(this.filter.costMonth) : null;
    const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const buckets = new Map();
    const addRecord = (asset, dateStr, kind, value) => {
      const d = DB._parseLocalDate(typeof dateStr === 'string' ? dateStr.trim() : '');
      if (!d) return;
      if (range && !(d >= range.start && d < range.end)) return;
      const year = d.getFullYear();
      const monthIndex = d.getMonth();
      const ym = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
      const key = `${String(asset.id)}|${ym}`;
      if (!buckets.has(key)) {
        buckets.set(key, {
          asset,
          ym,
          year,
          monthIndex,
          preventive: 0,
          corrective: 0,
        });
      }
      const bucket = buckets.get(key);
      if (kind === 'preventive') bucket.preventive += value;
      else bucket.corrective += value;
    };
    DB.getPreventive().forEach(record => {
      const asset = resolveAsset(record);
      if (!asset || !allowed.has(String(asset.id))) return;
      const evaluation = DB.getMaintenanceCost(record);
      const value = evaluation && evaluation.isIncluded && Number.isFinite(evaluation.value) ? evaluation.value : 0;
      addRecord(asset, this._financialDateFor(record), 'preventive', value);
    });
    DB.getCorrective().forEach(record => {
      const asset = resolveAsset(record);
      if (!asset || !allowed.has(String(asset.id))) return;
      const evaluation = DB.getMaintenanceCost(record);
      const value = evaluation && evaluation.isIncluded && Number.isFinite(evaluation.value) ? evaluation.value : 0;
      addRecord(asset, this._financialDateFor(record), 'corrective', value);
    });
    return [...buckets.values()]
      .filter(bucket => Number.isFinite(bucket.preventive + bucket.corrective) && (bucket.preventive + bucket.corrective) !== 0)
      .sort((a, b) => {
        const codeA = String(a.asset && a.asset.code || '');
        const codeB = String(b.asset && b.asset.code || '');
        if (codeA !== codeB) return codeA.localeCompare(codeB, 'es', { sensitivity: 'base' });
        return b.ym.localeCompare(a.ym);
      })
      .map(bucket => ([
        bucket.asset.code,
        bucket.asset.type,
        bucket.asset.brand,
        bucket.asset.model,
        bucket.asset.plate,
        bucket.asset.location,
        bucket.asset.localidad,
        bucket.asset.responsible,
        bucket.asset.status,
        this._costMonthLabel(bucket.ym),
        bucket.year,
        monthNames[bucket.monthIndex],
        bucket.preventive,
        bucket.corrective,
        bucket.preventive + bucket.corrective,
      ]));
  },

  _escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  // Escapes invoice text once for both the title attribute and the visible cell.
  _invoiceCell(value) {
    const text = value === null || value === undefined ? '' : String(value);
    if (!text.trim()) return '—';
    const escaped = this._escapeHtml(text);
    return { t: escaped, h: escaped };
  },

  // Exports keep the stored text and use an empty cell when there is no invoice.
  _invoiceExportValue(value) {
    if (value === null || value === undefined) return '';
    const text = String(value);
    return text.trim() ? text : '';
  },

  // CSV only: neutralize formula-like invoice text so Excel opens it as text.
  _csvInvoiceValue(value) {
    const text = this._invoiceExportValue(value);
    return /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  },

  exportExcel() {
    const data  = this.getFilteredData();
    if (!data.length) { showToast('Sin datos para exportar','error'); return; }
    let headers, rows, criteria = null;
    switch(this.reportType) {
      case 'assets': {
        const costMap = this._assetMaintenanceCostMap(this.filter.costMonth);
        criteria = this._assetExportCriteria(data, costMap);
        headers = ['Código','Tipo','Marca','Modelo','Año','Placa','Serie','Ubicación','Código de localidad','Responsable','Estado','Gasto de Mantenimiento'];
        rows = data.map(a=>{ const e = costMap.get(String(a.id)); const v = e ? e.totalMaintenanceCost : 0; return [a.code,a.type,a.brand,a.model,a.year,a.plate,a.serial,a.location,a.localidad,a.responsible,a.status,Number.isFinite(v) ? v : 0]; });
        break;
      }
      case 'preventive':
        headers = ['Activo','Servicio','Fecha de Servicio','Medidor','Costo','Técnico','No. Factura / Comprobante','Observaciones','Planta'];
        rows = data.map(p=>[p.assetCode,p.type,p.lastDoneDate,p.lastDoneKm||p.lastDoneHours,p.cost,p.techName,this._invoiceExportValue(p.invoiceNumber),p.observations,p.plant]);
        break;
      case 'corrective':
        headers = ['Activo','Fecha Falla','Categoría','Tiempo Muerto','Fecha Reparación','Proveedor','No. Factura / Comprobante','Observaciones','Costo MO','Costo Repuestos','Costo Total'];
        rows = data.map(c=>[c.assetCode,c.failureDate,c.failureCategory,c.downtimeHours,c.repairDate,c.provider,this._invoiceExportValue(c.invoiceNumber),c.description,c.laborCost,c.partsCost,c.totalCost]);
        break;
      default:
        headers = ['KPI','Valor'];
        rows = [['Disponibilidad',data[0]?.disponibilidad+'%'],['MTBF',data[0]?.mtbf+' hrs'],['Gasto Mensual',data[0]?.monthCost]];
    }

    // Use SheetJS if available, else CSV fallback
    if (window.XLSX) {
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      if (this.reportType === 'assets') {
        ws['!cols'] = [{wch:12},{wch:14},{wch:14},{wch:16},{wch:6},{wch:12},{wch:20},{wch:18},{wch:18},{wch:18},{wch:14},{wch:24}];
      }
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
      const monthlyRows = this.reportType === 'assets' ? this._assetMonthlyBreakdownRows(data) : [];
      const monthlyTotalPreventive = monthlyRows.reduce((sum, row) => sum + (Number(row[12]) || 0), 0);
      const monthlyTotalCorrective = monthlyRows.reduce((sum, row) => sum + (Number(row[13]) || 0), 0);
      const monthlyTotal = monthlyRows.reduce((sum, row) => sum + (Number(row[14]) || 0), 0);
      if (criteria && this.reportType === 'assets') {
        const wsCriteria = XLSX.utils.aoa_to_sheet([
          ['Criterio','Valor'],
          ['Reporte','Activos'],
          ['Tipo de detalle','Mensual por activo'],
          ['Código de localidad',criteria.locality],
          ['Período de Costos',criteria.period],
          ['Período incluido', this.filter.costMonth ? criteria.period : 'Todos los meses con movimiento'],
          ['Registros',criteria.records],
          ['Filas mensuales',monthlyRows.length],
          ['Total Gasto Preventivo',monthlyTotalPreventive],
          ['Total Gasto Correctivo',monthlyTotalCorrective],
          ['Total Gasto de Mantenimiento',criteria.totalCost],
        ]);
        wsCriteria['!cols'] = [{wch:32},{wch:34}];
        XLSX.utils.book_append_sheet(wb, wsCriteria, 'Criterios');
      } else if (criteria) {
        const wsCriteria = XLSX.utils.aoa_to_sheet([
          ['Criterio','Valor'],
          ['Reporte','Activos'],
          ['Código de localidad',criteria.locality],
          ['Período de Costos',criteria.period],
          ['Registros',criteria.records],
          ['Total Gasto de Mantenimiento',criteria.totalCost],
        ]);
        wsCriteria['!cols'] = [{wch:30},{wch:28}];
        XLSX.utils.book_append_sheet(wb, wsCriteria, 'Criterios');
      }
      if (this.reportType === 'assets') {
        const monthlyHeaders = ['Código','Tipo','Marca','Modelo','Placa','Ubicación','Código de localidad','Responsable','Estado','Período','Año','Mes','Gasto Preventivo','Gasto Correctivo','Total Mensual'];
        const monthlySheetRows = monthlyRows.slice();
        monthlySheetRows.push(['TOTAL GENERAL','','','','','','','','','','','',monthlyTotalPreventive,monthlyTotalCorrective,monthlyTotal]);
        const wsMonthly = XLSX.utils.aoa_to_sheet([monthlyHeaders, ...monthlySheetRows]);
        wsMonthly['!cols'] = [{wch:12},{wch:14},{wch:14},{wch:16},{wch:12},{wch:18},{wch:12},{wch:18},{wch:14},{wch:20},{wch:8},{wch:12},{wch:18},{wch:18},{wch:18}];
        const cellRef = (r, c) => {
          let n = c + 1;
          let letters = '';
          while (n > 0) {
            const rem = (n - 1) % 26;
            letters = String.fromCharCode(65 + rem) + letters;
            n = Math.floor((n - 1) / 26);
          }
          return letters + r;
        };
        [12, 13, 14].forEach(col => {
          for (let r = 1; r <= monthlySheetRows.length; r++) {
            const cell = wsMonthly[cellRef(r, col)];
            if (cell && typeof cell.v === 'number') cell.z = '"C$" #,##0.00';
          }
        });
        try { wsMonthly['!autofilter'] = { ref: `A1:O${monthlySheetRows.length + 1}` }; } catch (e) {}
        try { wsMonthly['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' }; } catch (e) {}
        XLSX.utils.book_append_sheet(wb, wsMonthly, 'Desglose Mensual');
      }
      XLSX.writeFile(wb, `reporte-flota-${this.reportType}-${new Date().toISOString().split('T')[0]}.xlsx`);
      showToast('Excel exportado correctamente','success');
    } else {
      // CSV fallback: headers must stay on line 1 for tabular compatibility.
      const invoiceCol = (this.reportType === 'preventive' || this.reportType === 'corrective') ? 6 : -1;
      const csvRows = rows.map(r=>r.map((c,i)=>i===invoiceCol ? this._csvInvoiceValue(c) : c));
      const csv = [headers, ...csvRows].map(r=>r.map(c=>`"${c===null||c===undefined?'':String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
      downloadFile(csv,`reporte-flota-${this.reportType}.csv`,'text/csv');
      showToast('CSV exportado (instale SheetJS para Excel nativo)','warning');
    }
  },

  exportPDF() {
    const data = this.getFilteredData();
    if (!data.length) { showToast('Sin datos para exportar','error'); return; }

    // Build a print-friendly page
    const printWin = window.open('','_blank','width=900,height=700');
    if (!printWin) { showToast('Permita ventanas emergentes para exportar el PDF','error'); return; }
    const cur  = DB.getCurrencySymbol(DB.getSettings().currency);
    const reportLabel = { assets:'Activos', preventive:'Mantenimiento Preventivo', corrective:'Correctivo', kpis:'KPIs' }[this.reportType] || this.reportType;
    const esc = (value) => this._escapeHtml(value);
    let tableHtml = '';
    let criteriaHtml = '';

    switch(this.reportType) {
      case 'assets': {
        const costMap = this._assetMaintenanceCostMap(this.filter.costMonth);
        const criteria = this._assetExportCriteria(data, costMap);
        criteriaHtml = `<p class="report-criteria"><strong>Código de localidad:</strong> ${esc(criteria.locality)} · <strong>Período de Costos:</strong> ${esc(criteria.period)} · <strong>Registros:</strong> ${esc(criteria.records)} · <strong>Total Gastos:</strong> ${esc(DB.fmtCurrency(criteria.totalCost))}</p>`;
        tableHtml = `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:10px;table-layout:fixed">
          <colgroup>${['8%','9%','10%','10%','5%','8%','11%','11%','10%','18%'].map(w=>`<col style="width:${w}">`).join('')}</colgroup>
          <thead><tr style="background:#1a56db;color:#fff">${['Código','Tipo','Marca','Modelo','Año','Placa','Ubicación','Código de localidad','Estado','Gasto de Mantenimiento'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
          <tbody>${data.map(a=>{ const e = costMap.get(String(a.id)); const v = e ? e.totalMaintenanceCost : 0; return `<tr><td>${esc(a.code)}</td><td>${esc(a.type)}</td><td>${esc(a.brand)}</td><td>${esc(a.model)}</td><td>${esc(a.year)}</td><td>${esc(a.plate||'—')}</td><td>${esc(a.location||'—')}</td><td>${esc(a.localidad||'—')}</td><td>${esc(a.status)}</td><td style="text-align:right">${esc(DB.fmtCurrency(v))}</td></tr>`; }).join('')}</tbody>
        </table>`;
        break;
      }
      case 'preventive':
        tableHtml = `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px">
          <thead><tr style="background:#1a56db;color:#fff">${['Activo','Servicio','Fecha','Medidor','Costo','Técnico','No. Factura / Comprobante','Observaciones','Planta'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
          <tbody>${data.map(p=>`<tr><td>${esc(p.assetCode)}</td><td>${esc(p.type)}</td><td>${esc(fmtDate(p.lastDoneDate))}</td><td>${esc(p.lastDoneKm?fmtKm(p.lastDoneKm):fmtHours(p.lastDoneHours))}</td><td>${esc(DB.fmtCurrency(p.cost||0))}</td><td>${esc(p.techName||'—')}</td><td>${esc(this._invoiceExportValue(p.invoiceNumber))}</td><td>${esc(p.observations||'—')}</td><td>${esc(p.plant||'—')}</td></tr>`).join('')}</tbody>
        </table>`;
        break;
      case 'corrective':
        tableHtml = `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px">
          <thead><tr style="background:#1a56db;color:#fff">${['Activo','Fecha Falla','Categoría','Tiempo Muerto','Proveedor','No. Factura / Comprobante','Observaciones','Costo Total'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
          <tbody>${data.map(c=>`<tr><td>${esc(c.assetCode)}</td><td>${esc(fmtDate(c.failureDate))}</td><td>${esc(c.failureCategory||'—')}</td><td>${esc(fmtHours(c.downtimeHours))}</td><td>${esc(c.provider||'—')}</td><td>${esc(this._invoiceExportValue(c.invoiceNumber))}</td><td>${esc(c.description||'—')}</td><td>${esc(DB.fmtCurrency((c.laborCost||0)+(c.partsCost||0)))}</td></tr>`).join('')}</tbody>
        </table>`;
        break;
      case 'kpis': {
        const k = data[0] || {};
        tableHtml = `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px">
          <thead><tr style="background:#1a56db;color:#fff"><th>Indicador</th><th>Valor</th></tr></thead>
          <tbody>
            ${[['Disponibilidad',`${k.disponibilidad}%`],['MTBF',`${fmtNumber(k.mtbf,0)} hrs`],['MTTR',fmtHours(k.mttr)],
               ['Gasto Mensual',DB.fmtCurrency(k.monthCost)],['Gasto Anual',DB.fmtCurrency(k.yearCost)],
               ['% Preventivo',`${k.preventPct}%`],['Correctivo',`${k.correctivePct}%`],
               ['Equipos Operativos',k.operativeAssets],['Fuera de Servicio',k.failedAssets],
               ['Fallas Este Año',k.totalCorrectiveThisYear],['Costo/Hora',`${cur} ${k.costPerHr}`],['Costo/Km',`${cur} ${k.costPerKm}`]
            ].map(([l,v])=>`<tr><td>${l}</td><td>${esc(v)}</td></tr>`).join('')}
          </tbody>
        </table>`;
        break;
      }
      default:
        tableHtml = `<p>${esc(data.length)} registros — ver pantalla para detalle</p>`;
    }

    printWin.document.write(`<!DOCTYPE html><html><head>
      <title>Reporte Flota — ${esc(new Date().toLocaleDateString('es'))}</title>
      <style>body{font-family:Arial,sans-serif;padding:20px;color:#111}h1{color:#1a56db}table{border-collapse:collapse}td,th{padding:6px 10px;border:1px solid #ccc;overflow-wrap:anywhere;word-break:break-word}th{background:#1a56db;color:#fff}.report-criteria{font-size:12px}</style>
    </head><body>
      <h1>🚛 Gestión Integral de Mantenimiento de Flota</h1>
      <p>Reporte: <strong>${esc(reportLabel)}</strong> — Fecha: ${esc(new Date().toLocaleDateString('es'))}</p>
      ${criteriaHtml}
      <hr>
      ${tableHtml}
      <p style="margin-top:20px;color:#666;font-size:11px">Generado por Fleet Management System — ${esc(new Date().toLocaleString('es'))}</p>
    </body></html>`);
    printWin.document.close();
    setTimeout(()=>{ printWin.print(); }, 500);
    showToast('Preparando PDF para impresión...','success');
  },
};
 
/* ====================================================
   SETTINGS MODULE
   ==================================================== */

const SettingsModule = {
  _saving: false,

  render() {
    if (!Auth.isAdmin()) return `<div class="empty-state"><div class="empty-icon">🔒</div><h3>Acceso Denegado</h3></div>`;
    const s = DB.getSettings();
    return `
    <div class="page-header">
      <div class="page-header-left"><h2>⚙️ Configuración</h2><p>Configuración general del sistema</p></div>
    </div>
    <div class="card" style="max-width:500px">
      <div class="card-title mb-16">Configuración General</div>
      <div class="form-group"><label class="form-label" for="sett-cur">Moneda</label>
        <input class="form-control" id="sett-cur" value="NIO" readonly placeholder="C$" aria-describedby="sett-cur-help">
        <small class="text-muted" id="sett-cur-help">Moneda fija del sistema: Córdoba nicaragüense (NIO).</small>
      </div>
      <div class="form-group"><label class="form-label" for="sett-days">Días de anticipación para alertas</label>
        <input class="form-control" type="number" id="sett-days" value="${s.alertDaysAhead||7}" min="1" max="30" step="1" aria-describedby="sett-days-help">
        <small class="text-muted" id="sett-days-help">Ingresa un número entero igual o mayor que 1.</small>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" id="settings-save-btn" onclick="SettingsModule.save()">💾 Guardar Configuración</button>
      </div>
    </div>
    <div class="card mt-16" style="max-width:500px">
      <div class="card-title mb-16">⚠️ Zona de Peligro</div>
      <button class="btn btn-danger" onclick="SettingsModule.resetData()">🗑️ Restablecer Datos de Ejemplo</button>
    </div>`;
  },

  async save() {
    if (this._saving) return;
    if (!Auth.isAdmin()) {
      showToast('Solo administradores pueden guardar configuración','error');
      return;
    }

    const daysEl = document.getElementById('sett-days');
    const days = parseInt(daysEl?.value, 10);

    if (!Number.isFinite(days) || days < 1) {
      showToast('Días de anticipación inválido','error');
      return;
    }

    const btn = document.getElementById('settings-save-btn');
    const prevDisabled = btn?.disabled;
    const prevHtml = btn?.innerHTML;

    this._saving = true;
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = 'Guardando...';
    }

    try {
      await DB.saveSettings({ currency: 'NIO', alertDaysAhead: days });
      DB.addAudit({ user: Auth.getSession()?.name || '', action: 'SETTINGS', detail: 'Configuración guardada' });
      showToast('Configuración guardada','success');
    } catch (err) {
      console.error('[Settings] Error guardando:', err);
      showToast('Error guardando configuración','error');
    } finally {
      this._saving = false;
      if (btn) {
        btn.disabled = prevDisabled;
        btn.innerHTML = prevHtml;
      }
    }
  },

  resetData() {
    if (!confirm('⚠️ ¿Restablecer todos los datos de ejemplo? Se perderán los cambios actuales.')) return;
    DB.resetData().then(() => {
      showToast('Datos restablecidos','success');
      App.navigate('dashboard');
    });
  },
};
