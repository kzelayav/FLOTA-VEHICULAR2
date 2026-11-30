/* ====================================================
   QA — Filtros Localidad / Período de Costos (Reportes)
   Pruebas de integración sin dependencias.
   ==================================================== */
(() => {
  'use strict';

  const EMPTY_FILTER = {
    dateFrom: '', dateTo: '', plant: '', locality: '', type: '',
    responsible: '', status: '', asset: '', costMonth: '',
  };

  const results = [];
  const toasts = [];
  const downloads = [];

  window.__toasts = toasts;
  window.__downloads = downloads;

  window.showToast = (message, type) => { toasts.push({ message, type }); };
  window.Auth = {
    canDelete: () => false,
    getSession: () => ({ id: 'qa', role: 'admin', active: true, name: 'QA' }),
  };
  window.fmtKm = (value) => `${Number(value).toLocaleString('es-NI')} km`;
  window.fmtHours = (value) => `${Number(value).toLocaleString('es-NI')} h`;
  window.fmtDate = (value) => value || '—';
  window.fmtNumber = (value, decimals = 0) => Number(value).toLocaleString('es-NI', {
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  });
  window.downloadFile = (content, filename, mimeType) => {
    downloads.push({ content, filename, mimeType });
  };
  window.App = {
    navigate: () => { renderReportsPage(); },
  };

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  function assertEqual(actual, expected, message) {
    const actualText = JSON.stringify(actual);
    const expectedText = JSON.stringify(expected);
    if (actualText !== expectedText) {
      throw new Error(`${message}\n  esperado: ${expectedText}\n  actual:   ${actualText}`);
    }
  }

  function assertIncludes(haystack, needle, message) {
    if (!String(haystack).includes(needle)) {
      throw new Error(`${message}\n  no se encontró: ${needle}\n  en: ${String(haystack).slice(0, 400)}`);
    }
  }

  function assertFilterEmpty() {
    assertEqual(ReportsModule.filter, EMPTY_FILTER, 'El filtro debe quedar completamente vacío');
  }

  function renderReportsPage() {
    const host = document.getElementById('qa-page');
    host.innerHTML = ReportsModule.render();
    ReportsModule.init();
  }

  function resetReports(overrides = {}) {
    ReportsModule.reportType = 'assets';
    ReportsModule.filter = Object.assign({}, EMPTY_FILTER, overrides);
    renderReportsPage();
  }

  function kpiValues() {
    return [...document.querySelectorAll('#qa-page #reports-v2-kpi-region .reports-v2-kpi-value')]
      .map(el => el.textContent.trim());
  }

  function tableHeaders() {
    return [...document.querySelectorAll('#qa-page .reports-v2-table thead th')]
      .map(el => el.textContent.trim());
  }

  function tableRows() {
    return [...document.querySelectorAll('#qa-page .reports-v2-table tbody tr')];
  }

  function rowCells(row) {
    return [...row.querySelectorAll('td')].map(td => td.textContent.trim());
  }

  function installFixtureData() {
    window.QA_installReportsFixture();
  }

  function setWindowOpen(fn) {
    const original = window.open;
    try {
      window.open = fn;
    } catch (error) {
      Object.defineProperty(window, 'open', { configurable: true, writable: true, value: fn });
    }
    return () => {
      try {
        window.open = original;
      } catch (error) {
        Object.defineProperty(window, 'open', { configurable: true, writable: true, value: original });
      }
    };
  }

  function withFakePrintWindow(callback) {
    let fakeWin = null;
    const restore = setWindowOpen(() => {
      fakeWin = {
        document: {
          html: '',
          write(html) { this.html += html; },
          close() {},
        },
        print() {},
      };
      return fakeWin;
    });
    try {
      callback();
    } finally {
      restore();
    }
    return fakeWin;
  }

  function withBlockedPopup(callback) {
    const restore = setWindowOpen(() => null);
    try {
      callback();
    } finally {
      restore();
    }
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch !== '\r') {
        field += ch;
      }
    }
    if (field !== '' || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  function installFakeXLSX() {
    const state = { workbook: null, filename: null };
    const fakeXLSX = {
      utils: {
        aoa_to_sheet: (rows) => ({ rows }),
        book_new: () => ({ sheets: [] }),
        book_append_sheet: (workbook, worksheet, name) => {
          workbook.sheets.push({ name, ws: worksheet });
        },
      },
      writeFile: (workbook, filename) => {
        state.workbook = workbook;
        state.filename = filename;
      },
    };
    window.XLSX = fakeXLSX;
    return state;
  }

  function exportCsvFallback() {
    const previousXLSX = window.XLSX;
    window.XLSX = undefined;
    downloads.length = 0;
    try {
      ReportsModule.exportExcel();
    } finally {
      window.XLSX = previousXLSX;
    }
    return downloads[0];
  }

  async function test(name, fn) {
    try {
      await fn();
      results.push({ name, pass: true });
    } catch (error) {
      results.push({ name, pass: false, error: error && error.message ? error.message : String(error) });
    }
  }

  async function runTests() {
    installFixtureData();

    await test('Localidad: opciones reales, sin vacíos, deduplicadas y ordenadas', () => {
      assertEqual(ReportsModule._localityOptions(), ['León', 'Managua', 'San José'], 'Localidades inesperadas');
    });

    await test('Localidad y Planta: catálogos independientes', () => {
      resetReports();
      const localities = [...document.querySelectorAll('#qa-page #rf-locality option')]
        .map(option => option.value).filter(Boolean);
      const plants = [...document.querySelectorAll('#qa-page #rf-plant option')]
        .map(option => option.value).filter(Boolean);
      assertEqual(localities, ['León', 'Managua', 'San José'], 'Opciones de localidad inesperadas');
      assertEqual(plants, ['Planta Norte', 'Planta Sur', 'Bodega Central', 'Finca Sur'], 'Opciones de planta inesperadas');
    });

    await test('Período de Costos: meses reales, únicos, más recientes primero', () => {
      const months = ReportsModule._costMonthOptions();
      assertEqual(months, ['2026-12', '2026-11', '2026-10', '2026-09'], 'Meses inesperados');
      assertEqual(new Set(months).size, months.length, 'No debe haber meses duplicados');
      assert(!months.includes('2026-02'), 'Una fecha inválida no debe crear una opción de mes');
      assert(!months.includes('2027-01'), 'No debe inventar meses futuros sin registros');
    });

    await test('Período de Costos: etiquetas y rango local inclusivo/exclusivo', () => {
      assertEqual(ReportsModule._costMonthLabel('2026-11'), 'Noviembre 2026', 'Etiqueta de mes incorrecta');
      assertEqual(ReportsModule._costMonthLabel(''), 'Total histórico', 'Etiqueta histórica incorrecta');
      assertEqual(ReportsModule._costMonthLabel('2026-13'), 'Total histórico', 'Mes inválido debe caer a histórico');
      const range = ReportsModule._costMonthRange('2026-11');
      assert(range, 'El rango de noviembre debe existir');
      assertEqual(range.start.getTime(), new Date(2026, 10, 1).getTime(), 'Inicio de mes incorrecto');
      assertEqual(range.end.getTime(), new Date(2026, 11, 1).getTime(), 'Fin exclusivo incorrecto');
      assertEqual(ReportsModule._costMonthRange('2026-13'), null, 'Mes inválido debe devolver null');
      const parsed = DB._parseLocalDate('2026-11-30');
      assert(parsed && parsed.getDate() === 30 && parsed.getMonth() === 10, 'La fecha local no debe desplazarse por zona horaria');
    });

    await test('Contrato de fecha financiera: preventivo lastDoneDate / correctivo repairDate', () => {
      assertEqual(ReportsModule._financialDateFor({ tipo: 'preventivo', lastDoneDate: '2026-11-15', repairDate: '2026-12-01' }), '2026-11-15', 'Preventivo debe usar lastDoneDate');
      assertEqual(ReportsModule._financialDateFor({ tipo: 'correctivo', lastDoneDate: '2026-11-15', repairDate: '2026-12-01' }), '2026-12-01', 'Correctivo debe usar repairDate');
      assertEqual(ReportsModule._financialDateFor({ tipo: 'correctivo', repairDate: '' }), '', 'Correctivo sin repairDate no debe caer a failureDate');
    });

    await test('Escape HTML: entidades, null, undefined y cero', () => {
      assertEqual(ReportsModule._escapeHtml(null), '', 'null debe quedar vacío');
      assertEqual(ReportsModule._escapeHtml(undefined), '', 'undefined debe quedar vacío');
      assertEqual(ReportsModule._escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;', 'Entidades HTML esperadas');
      assertEqual(ReportsModule._escapeHtml(0), '0', 'Cero debe conservarse como texto');
    });

    await test('Costos históricos: incluye todos los costos incluidos y conserva totales', () => {
      const map = ReportsModule._assetMaintenanceCostMap('');
      assertEqual(map.get('a1').preventiveCost, 1159, 'Preventivo histórico A1');
      assertEqual(map.get('a1').correctiveCost, 200, 'Correctivo histórico A1');
      assertEqual(map.get('a1').totalMaintenanceCost, 1359, 'Total histórico A1');
      assertEqual(map.get('a2').totalMaintenanceCost, 75, 'Total histórico A2');
      assertEqual(map.get('a3').totalMaintenanceCost, 65, 'Total histórico A3');
      assertEqual(map.get('a4').totalMaintenanceCost, 97, 'Total histórico A4');
      assertEqual(map.get('a5').totalMaintenanceCost, 100, 'Total histórico A5');
      assertEqual(map.get('a6').totalMaintenanceCost, 0, 'Activo sin mantenimientos debe conservar costo 0');
    });

    await test('Costos mensuales: límites de mes y fecha financiera real', () => {
      const map = ReportsModule._assetMaintenanceCostMap('2026-11');
      assertEqual(map.get('a1').totalMaintenanceCost, 100, 'A1 noviembre: incluye 15-nov y costo cero, excluye reparación de diciembre');
      assertEqual(map.get('a2').totalMaintenanceCost, 75, 'A2 noviembre: usa repairDate 20-nov y excluye negativo');
      assertEqual(map.get('a3').totalMaintenanceCost, 40, 'A3 noviembre: incluye el último día 30-nov');
      assertEqual(map.get('a4').totalMaintenanceCost, 10, 'A4 noviembre: incluye 30-nov y excluye 31-oct/sin repairDate');
      assertEqual(map.get('a5').totalMaintenanceCost, 0, 'A5 noviembre: excluye 1-dic');
      assertEqual(map.get('a6').totalMaintenanceCost, 0, 'A6 sin registros debe quedar en 0');
      const total = [...map.values()].reduce((sum, item) => sum + item.totalMaintenanceCost, 0);
      assertEqual(total, 225, 'Total mensual de noviembre');
      const december = ReportsModule._assetMaintenanceCostMap('2026-12');
      assertEqual(december.get('a1').totalMaintenanceCost, 200, 'A1 diciembre usa repairDate');
      assertEqual(december.get('a5').totalMaintenanceCost, 100, 'A5 diciembre suma preventivo y correctivo');
      const emptyMonth = ReportsModule._assetMaintenanceCostMap('2026-08');
      assertEqual([...emptyMonth.values()].every(item => item.totalMaintenanceCost === 0), true, 'Un mes sin registros no debe ocultar activos ni inventar costos');
      const invalidMonth = ReportsModule._assetMaintenanceCostMap('2026-13');
      assertEqual([...invalidMonth.values()].every(item => item.totalMaintenanceCost === 0), true, 'Un mes inválido debe producir costos 0');
    });

    await test('Filtros combinados: Localidad + Planta + Estado + Tipo + Activo + Responsable', () => {
      resetReports();
      assertEqual(ReportsModule.getFilteredData().length, 6, 'Sin filtros deben verse todos los activos');
      ReportsModule.filter.locality = 'Managua';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-001', 'FL-002'], 'Localidad exacta');
      ReportsModule.filter.locality = 'MANAGUA';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-001', 'FL-002'], 'Localidad debe ser insensible a mayúsculas');
      ReportsModule.filter.locality = 'León';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-003'], 'Localidad León');
      ReportsModule.filter.locality = '';
      ReportsModule.filter.plant = 'Bodega Central';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-004', 'FL-006'], 'Planta debe seguir funcionando sola');
      ReportsModule.filter.locality = 'Managua';
      ReportsModule.filter.plant = 'Planta Norte';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-001'], 'Localidad + Planta con AND');
      ReportsModule.filter.plant = 'Planta Sur';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-002'], 'Localidad + otra Planta');
      ReportsModule.filter.plant = '';
      ReportsModule.filter.status = 'mantenimiento';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-002'], 'Localidad + Estado');
      ReportsModule.filter.status = '';
      ReportsModule.filter.type = 'Camión';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-001'], 'Localidad + Tipo');
      ReportsModule.filter.type = '';
      ReportsModule.filter.asset = 'FL-002';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-002'], 'Localidad + búsqueda de activo');
      ReportsModule.filter.asset = '';
      ReportsModule.filter.responsible = 'Ana';
      assertEqual(ReportsModule.getFilteredData().map(a => a.code), ['FL-001'], 'Localidad + Responsable');
      ReportsModule.filter.responsible = '';
      ReportsModule.filter.plant = 'Planta Sur';
      ReportsModule.filter.locality = 'León';
      assertEqual(ReportsModule.getFilteredData().length, 0, 'Combinación sin coincidencias debe quedar vacía');
    });

    await test('KPIs, conteo y tabla usan la Localidad y no cambian por el mes', () => {
      resetReports({ locality: 'Managua' });
      assertEqual(kpiValues(), ['2', '1', '1', '0'], 'KPIs con Localidad Managua');
      assertEqual(document.getElementById('rep-count').textContent.trim(), '2 registros encontrados', 'Conteo con Localidad');
      const headers = tableHeaders();
      assertEqual(headers.slice(0, 11), ['Código', 'Tipo', 'Marca', 'Modelo', 'Año', 'Placa', 'Ubicación', 'Código de localidad', 'Estado', 'Medidor', 'Gasto de Mantenimiento'], 'Encabezados de tabla');
      let rows = tableRows();
      assertEqual(rows.length, 2, 'Filas con Localidad Managua');
      let first = rowCells(rows[0]);
      assertEqual(first[7], 'Managua', 'Columna Localidad en pantalla');
      assertEqual(first[8], 'operativo', 'Columna Estado en pantalla');
      assertIncludes(first[10], '1,359.00', 'Costo histórico de A1 en pantalla');

      ReportsModule.filter.costMonth = '2026-11';
      ReportsModule.renderPreview();
      assertEqual(kpiValues(), ['2', '1', '1', '0'], 'El mes no debe alterar los KPIs de estado');
      rows = tableRows();
      assertEqual(rows.length, 2, 'El mes no debe ocultar activos');
      first = rowCells(rows[0]);
      assertEqual(first[8], 'operativo', 'El mes no debe alterar el estado');
      assertIncludes(first[10], '100.00', 'Costo mensual A1');
      assertIncludes(rowCells(rows[1])[10], '75.00', 'Costo mensual A2');
    });

    await test('Costo C$ 0.00 visible y mes sin registros no oculta activos', () => {
      resetReports({ locality: 'San José', costMonth: '2026-11' });
      let rows = tableRows();
      assertEqual(rows.length, 1, 'El activo con costo cero debe seguir visible');
      assertIncludes(rowCells(rows[0])[10], '0.00', 'Debe mostrarse C$ 0.00');
      assertEqual(kpiValues(), ['1', '1', '0', '0'], 'KPIs de San José');

      resetReports({ costMonth: '2026-08' });
      rows = tableRows();
      assertEqual(rows.length, 6, 'Un mes sin registros no debe ocultar activos');
      assertEqual(rows.every(row => rowCells(row)[10].includes('0.00')), true, 'Todos los costos deben ser cero');
      assertEqual(kpiValues(), ['6', '4', '1', '1'], 'El mes no debe alterar estados');
    });

    await test('La leyenda de filtros refleja Localidad y Período', () => {
      resetReports();
      const hint = document.getElementById('rep-filter-hint');
      assertIncludes(hint.textContent, 'Todos los códigos de localidad', 'Leyenda inicial de Código de localidad');
      assertIncludes(hint.textContent, 'Total histórico', 'Leyenda inicial de Período');
      ReportsModule.filter.locality = 'Managua';
      ReportsModule.filter.costMonth = '2026-11';
      ReportsModule.renderPreview();
      assertIncludes(hint.textContent, 'Código de localidad: Managua', 'Leyenda debe actualizar Código de localidad');
      assertIncludes(hint.textContent, 'Período de Costos: Noviembre 2026', 'Leyenda debe actualizar Período');
    });

    await test('Limpiar filtros: restablece filtros, controles, KPIs, conteo y tabla', () => {
      resetReports();
      ReportsModule.filter = {
        dateFrom: '2026-01-01', dateTo: '2026-12-31', plant: 'Planta Norte',
        locality: 'Managua', type: 'Camión', responsible: 'Ana',
        status: 'operativo', asset: 'FL-001', costMonth: '2026-11',
      };
      renderReportsPage();
      assertEqual(document.getElementById('rf-locality').value, 'Managua', 'Control Localidad antes de limpiar');
      assertEqual(document.getElementById('rf-cost-month').value, '2026-11', 'Control Período antes de limpiar');
      assertEqual(document.getElementById('rf-plant').value, 'Planta Norte', 'Control Planta antes de limpiar');
      assertEqual(document.getElementById('rf-type').value, 'Camión', 'Control Tipo antes de limpiar');
      assertEqual(document.getElementById('rf-status').value, 'operativo', 'Control Estado antes de limpiar');
      assertEqual(document.getElementById('rf-asset').value, 'FL-001', 'Control Activo antes de limpiar');
      assertEqual(document.getElementById('rf-resp').value, 'Ana', 'Control Responsable antes de limpiar');

      ReportsModule.clearFilters();
      assertFilterEmpty();
      assertEqual(document.getElementById('rf-locality').value, '', 'Control Localidad después de limpiar');
      assertEqual(document.getElementById('rf-cost-month').value, '', 'Control Período después de limpiar');
      assertEqual(document.getElementById('rf-plant').value, '', 'Control Planta después de limpiar');
      assertEqual(document.getElementById('rf-type').value, '', 'Control Tipo después de limpiar');
      assertEqual(document.getElementById('rf-status').value, '', 'Control Estado después de limpiar');
      assertEqual(document.getElementById('rf-asset').value, '', 'Control Activo después de limpiar');
      assertEqual(document.getElementById('rf-resp').value, '', 'Control Responsable después de limpiar');
      assertEqual(document.getElementById('rep-count').textContent.trim(), '6 registros encontrados', 'Conteo después de limpiar');
      assertEqual(kpiValues(), ['6', '4', '1', '1'], 'KPIs después de limpiar');
      assertEqual(tableRows().length, 6, 'Tabla después de limpiar');
      const hint = document.getElementById('rep-filter-hint').textContent;
      assertIncludes(hint, 'Todos los códigos de localidad', 'Leyenda después de limpiar');
      assertIncludes(hint, 'Total histórico', 'Período después de limpiar');
    });

    await test('Limpiar filtros: también restablece fechas visuales del reporte preventivo', () => {
      ReportsModule.reportType = 'preventive';
      ReportsModule.filter = {
        dateFrom: '2026-01-01', dateTo: '2026-12-31', plant: 'Planta Norte',
        locality: 'Managua', type: 'Camión', responsible: 'Ana',
        status: 'operativo', asset: 'FL-001', costMonth: '2026-11',
      };
      renderReportsPage();
      assertEqual(document.getElementById('rf-from').value, '2026-01-01', 'Fecha Desde antes de limpiar');
      assertEqual(document.getElementById('rf-to').value, '2026-12-31', 'Fecha Hasta antes de limpiar');
      ReportsModule.clearFilters();
      assertFilterEmpty();
      assertEqual(document.getElementById('rf-from').value, '', 'Fecha Desde después de limpiar');
      assertEqual(document.getElementById('rf-to').value, '', 'Fecha Hasta después de limpiar');
      assertEqual(document.getElementById('rf-asset').value, '', 'Activo después de limpiar');
      assertEqual(document.getElementById('rf-plant').value, '', 'Planta después de limpiar');
    });

    await test('Excel nativo: misma data, columna Localidad y hoja de criterios', () => {
      resetReports({ locality: 'Managua', costMonth: '2026-11' });
      const state = installFakeXLSX();
      ReportsModule.exportExcel();
      assert(state.filename && state.filename.startsWith('reporte-flota-assets-'), 'Nombre de archivo Excel inesperado');
      assert(state.filename.endsWith('.xlsx'), 'El archivo debe ser XLSX');
      assertEqual(state.workbook.sheets.length, 3, 'Debe haber hojas Reporte, Criterios y Desglose Mensual');
      assertEqual(state.workbook.sheets.map(sheet => sheet.name), ['Reporte', 'Criterios', 'Desglose Mensual'], 'Nombres de hojas');
      const report = state.workbook.sheets[0].ws;
      assertEqual(report.rows.length, 3, 'Encabezado + dos activos filtrados');
      assertEqual(report.rows[0].slice(0, 12), ['Código', 'Tipo', 'Marca', 'Modelo', 'Año', 'Placa', 'Serie', 'Ubicación', 'Código de localidad', 'Responsable', 'Estado', 'Gasto de Mantenimiento'], 'Encabezados Excel');
      assertEqual(report.rows[1][0], 'FL-001', 'Primer activo Excel');
      assertEqual(report.rows[1][8], 'Managua', 'Localidad Excel A1');
      assertEqual(report.rows[1][11], 100, 'Costo mensual Excel A1');
      assertEqual(report.rows[2][0], 'FL-002', 'Segundo activo Excel');
      assertEqual(report.rows[2][11], 75, 'Costo mensual Excel A2');
      assertEqual(report['!cols'].length, 12, 'Anchos de columna Excel');
      const criteria = state.workbook.sheets[1].ws;
      assertEqual(criteria.rows, [
        ['Criterio', 'Valor'],
        ['Reporte', 'Activos'],
        ['Tipo de detalle', 'Mensual por activo'],
        ['Código de localidad', 'Managua'],
        ['Período de Costos', 'Noviembre 2026'],
        ['Período incluido', 'Noviembre 2026'],
        ['Registros', 2],
        ['Filas mensuales', 2],
        ['Total Gasto Preventivo', 100],
        ['Total Gasto Correctivo', 75],
        ['Total Gasto de Mantenimiento', 175],
      ], 'Hoja de criterios Excel');
      const monthly = state.workbook.sheets[2].ws;
      assertEqual(monthly.rows.length, 4, 'Encabezado + dos filas mensuales + total');
      assertEqual(monthly.rows[0], ['Código', 'Tipo', 'Marca', 'Modelo', 'Placa', 'Ubicación', 'Código de localidad', 'Responsable', 'Estado', 'Período', 'Año', 'Mes', 'Gasto Preventivo', 'Gasto Correctivo', 'Total Mensual'], 'Encabezados de desglose mensual');
      assertEqual(monthly.rows[1][0], 'FL-001', 'Primer activo del desglose');
      assertEqual(monthly.rows[1][9], 'Noviembre 2026', 'Período del desglose');
      assertEqual(monthly.rows[1][12], 100, 'Gasto preventivo mensual A1');
      assertEqual(monthly.rows[1][13], 0, 'Gasto correctivo mensual A1');
      assertEqual(monthly.rows[1][14], 100, 'Total mensual A1');
      assertEqual(monthly.rows[2][0], 'FL-002', 'Segundo activo del desglose');
      assertEqual(monthly.rows[2][12], 0, 'Gasto preventivo mensual A2');
      assertEqual(monthly.rows[2][13], 75, 'Gasto correctivo mensual A2');
      assertEqual(monthly.rows[2][14], 75, 'Total mensual A2');
      assertEqual(monthly.rows[3][0], 'TOTAL GENERAL', 'Fila de total general');
      assertEqual(monthly.rows[3][12], 100, 'Total preventivo general');
      assertEqual(monthly.rows[3][13], 75, 'Total correctivo general');
      assertEqual(monthly.rows[3][14], 175, 'Total mensual general');
    });

    await test('CSV de respaldo: encabezados en línea 1, Localidad y misma data', () => {
      resetReports({ locality: 'Managua', costMonth: '2026-11' });
      const download = exportCsvFallback();
      assert(download, 'Debe generarse un CSV');
      const csv = download.content;
      const lines = csv.split('\n');
      assertEqual(download.filename, 'reporte-flota-assets.csv', 'Nombre CSV');
      assertEqual(download.mimeType, 'text/csv', 'MIME CSV');
      assertEqual(lines[0], '"Código","Tipo","Marca","Modelo","Año","Placa","Serie","Ubicación","Código de localidad","Responsable","Estado","Gasto de Mantenimiento"', 'Los encabezados deben estar en la línea 1');
      assert(!csv.includes('"Reporte","Activos"'), 'No debe haber preámbulo de criterios');
      assert(!csv.includes('"Período de Costos"'), 'No debe haber metadatos antes del encabezado');
      assert(!csv.includes('"Registros"'), 'No debe haber conteo antes del encabezado');
      assertIncludes(csv, '"Código de localidad"', 'Encabezado Código de localidad CSV');
      assertIncludes(csv, '"Gasto de Mantenimiento"', 'Encabezado de gasto CSV');
      assertIncludes(csv, '"FL-001"', 'Activo A1 CSV');
      assertIncludes(csv, '"FL-002"', 'Activo A2 CSV');
      const parsed = parseCsv(csv);
      assertEqual(parsed.length, 3, 'Encabezado + dos activos filtrados');
      assertEqual(parsed.every(row => row.length === 12), true, 'Todas las filas deben tener 12 columnas');
      assertEqual(parsed[1][8], 'Managua', 'Localidad A1 en CSV');
      assertEqual(parsed[2][8].trim().toLowerCase(), 'managua', 'Localidad A2 en CSV');
      assertEqual(parsed[1][11], '100', 'Gasto mensual A1 en CSV');
      assertEqual(parsed[2][11], '75', 'Gasto mensual A2 en CSV');

      resetReports({ locality: 'Managua', costMonth: '' });
      const historical = parseCsv(exportCsvFallback().content);
      assertEqual(historical[1][11], '1359', 'Total histórico A1 en CSV');
      assertEqual(historical[2][11], '75', 'Total histórico A2 en CSV');
    });

    await test('CSV: comas, comillas y saltos de línea quedan escapados', () => {
      const asset = DB.getAssets().find(a => a.id === 'a1');
      const original = { ...asset };
      try {
        asset.brand = 'Marca, con coma';
        asset.model = 'Modelo "Especial"';
        asset.plate = 'Placa\nSegunda línea';
        resetReports({ locality: 'Managua', costMonth: '2026-11' });
        const csv = exportCsvFallback().content;
        const parsed = parseCsv(csv);
        assertEqual(parsed.length, 3, 'Encabezado + dos activos');
        assertEqual(parsed.every(row => row.length === 12), true, 'Todas las filas deben tener 12 columnas');
        assertEqual(parsed[1][2], 'Marca, con coma', 'Coma preservada dentro del campo');
        assertEqual(parsed[1][3], 'Modelo "Especial"', 'Comillas preservadas dentro del campo');
        assertEqual(parsed[1][5], 'Placa\nSegunda línea', 'Salto de línea preservado dentro del campo');
        assertIncludes(csv, '"Marca, con coma"', 'Campo con coma entre comillas');
        assertIncludes(csv, '"Modelo ""Especial"""', 'Comillas dobles escapadas');
        assertIncludes(csv, '"Placa\nSegunda línea"', 'Salto de línea entre comillas');
      } finally {
        Object.assign(asset, original);
      }
    });

    await test('PDF: misma data, Localidad, Período y columna Localidad', () => {
      resetReports({ locality: 'Managua', costMonth: '2026-11' });
      const fakeWin = withFakePrintWindow(() => ReportsModule.exportPDF());
      assert(fakeWin, 'Debe abrirse la ventana de impresión');
      const html = fakeWin.document.html;
      assertIncludes(html, '<strong>Código de localidad:</strong> Managua', 'Criterio Código de localidad PDF');
      assertIncludes(html, '<strong>Período de Costos:</strong> Noviembre 2026', 'Criterio Período PDF');
      assertIncludes(html, '<strong>Registros:</strong> 2', 'Criterio Registros PDF');
      assertIncludes(html, 'Total Gastos:</strong> C$ 175.00', 'Criterio Total PDF');
      assertIncludes(html, '<th>Código de localidad</th>', 'Columna Código de localidad PDF');
      assertIncludes(html, 'FL-001', 'Activo A1 PDF');
      assertIncludes(html, 'FL-002', 'Activo A2 PDF');
      assertIncludes(html, '100.00', 'Costo A1 PDF');
      assertIncludes(html, '75.00', 'Costo A2 PDF');
      assertEqual((html.match(/<th>/g) || []).length, 10, 'Cantidad de columnas PDF');
      assertEqual((html.match(/<col style/g) || []).length, 10, 'Cantidad de anchos PDF');
    });

    await test('PDF: escapa valores dinámicos y neutraliza HTML malicioso', () => {
      const asset = DB.getAssets().find(a => a.id === 'a1');
      const original = { ...asset };
      try {
        Object.assign(asset, {
          code: '<img src=x onerror=alert(1)>',
          type: 'Camión & <b>Especial</b>',
          brand: 'A < B',
          model: '"Especial"',
          plate: "O'Brien",
          location: 'Norte & Centro',
          localidad: 'Norte & Centro',
          status: 'operativo <script>alert(1)</script>',
        });
        ReportsModule.reportType = 'assets';
        ReportsModule.filter = { ...EMPTY_FILTER, locality: 'Norte & Centro', costMonth: '2026-11' };
        const fakeWin = withFakePrintWindow(() => ReportsModule.exportPDF());
        assert(fakeWin, 'Debe abrirse la ventana de impresión');
        const html = fakeWin.document.html;
        assertIncludes(html, '&lt;img src=x onerror=alert(1)&gt;', 'Código malicioso escapado');
        assertIncludes(html, 'Camión &amp; &lt;b&gt;Especial&lt;/b&gt;', 'Tipo escapado');
        assertIncludes(html, 'A &lt; B', 'Marca escapada');
        assertIncludes(html, '&quot;Especial&quot;', 'Modelo escapado');
        assertIncludes(html, 'O&#39;Brien', 'Placa escapada');
        assertIncludes(html, 'Norte &amp; Centro', 'Ubicación y Localidad escapadas');
        assertIncludes(html, '<strong>Código de localidad:</strong> Norte &amp; Centro', 'Criterio Código de localidad escapado');
        assertIncludes(html, '<strong>Período de Costos:</strong> Noviembre 2026', 'Criterio Período conservado');
        assertIncludes(html, 'Total Gastos:</strong> C$ 100.00', 'Criterio Total conservado');
        assertIncludes(html, 'operativo &lt;script&gt;alert(1)&lt;/script&gt;', 'Estado escapado');
        assert(!html.includes('<img'), 'No debe aparecer una etiqueta img ejecutable');
        assert(!html.includes('<script'), 'No debe aparecer una etiqueta script');
        assert(!html.includes('<b>'), 'No debe aparecer una etiqueta b inyectada');
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        assertEqual(parsed.querySelectorAll('img').length, 0, 'El DOM del PDF no debe contener img');
        assertEqual(parsed.querySelectorAll('script').length, 0, 'El DOM del PDF no debe contener script');
        assertEqual(parsed.querySelectorAll('b').length, 0, 'El DOM del PDF no debe contener b inyectada');
        const text = parsed.body.textContent;
        assertIncludes(text, 'Norte & Centro', 'Texto legítimo de Localidad');
        assertIncludes(text, 'A < B', 'Texto legítimo de Marca');
        assertIncludes(text, '"Especial"', 'Texto legítimo de Modelo');
        assertIncludes(text, "O'Brien", 'Texto legítimo de Placa');
        assertIncludes(text, '<img src=x onerror=alert(1)>', 'Texto legítimo del código');
        assertIncludes(text, 'Código de localidad:', 'Criterios PDF conservados');
        assertIncludes(text, 'Noviembre 2026', 'Período PDF conservado');
        assertEqual(parsed.querySelectorAll('th').length, 10, 'Columnas PDF conservadas');
        assertEqual(parsed.querySelectorAll('col').length, 10, 'Anchos PDF conservados');
      } finally {
        Object.assign(asset, original);
      }
    });

    await test('PDF: escapa textos de mantenimiento preventivo y correctivo', () => {
      const preventive = DB.getPreventive()[0];
      const corrective = DB.getCorrective()[0];
      const originalPreventive = { ...preventive };
      const originalCorrective = { ...corrective };
      try {
        Object.assign(preventive, {
          assetCode: '<b>FL-001</b>',
          type: 'Servicio & <i>Especial</i>',
          techName: "O'Brien <script>alert(1)</script>",
          observations: 'A < B & "C"',
          plant: 'Norte & Centro',
        });
        Object.assign(corrective, {
          assetCode: '<img src=x onerror=alert(1)>',
          failureCategory: 'Falla & <b>Grave</b>',
          provider: "Proveedor 'X'",
          description: 'Descripción, con coma y "comillas"',
        });

        ReportsModule.reportType = 'preventive';
        ReportsModule.filter = { ...EMPTY_FILTER };
        let fakeWin = withFakePrintWindow(() => ReportsModule.exportPDF());
        let html = fakeWin.document.html;
        assertIncludes(html, '&lt;b&gt;FL-001&lt;/b&gt;', 'Activo preventivo escapado');
        assertIncludes(html, 'Servicio &amp; &lt;i&gt;Especial&lt;/i&gt;', 'Servicio preventivo escapado');
        assertIncludes(html, 'O&#39;Brien &lt;script&gt;alert(1)&lt;/script&gt;', 'Técnico preventivo escapado');
        assertIncludes(html, 'A &lt; B &amp; &quot;C&quot;', 'Observaciones preventivas escapadas');
        assert(!html.includes('<script'), 'Preventivo no debe contener script');
        assert(!html.includes('<i>'), 'Preventivo no debe contener i inyectada');
        let parsed = new DOMParser().parseFromString(html, 'text/html');
        assertEqual(parsed.querySelectorAll('script, i, b, img').length, 0, 'Preventivo sin etiquetas inyectadas');
        assertIncludes(parsed.body.textContent, "O'Brien <script>alert(1)</script>", 'Texto legítimo del técnico');

        ReportsModule.reportType = 'corrective';
        ReportsModule.filter = { ...EMPTY_FILTER };
        fakeWin = withFakePrintWindow(() => ReportsModule.exportPDF());
        html = fakeWin.document.html;
        assertIncludes(html, '&lt;img src=x onerror=alert(1)&gt;', 'Activo correctivo escapado');
        assertIncludes(html, 'Falla &amp; &lt;b&gt;Grave&lt;/b&gt;', 'Categoría correctiva escapada');
        assertIncludes(html, 'Proveedor &#39;X&#39;', 'Proveedor correctivo escapado');
        assertIncludes(html, 'Descripción, con coma y &quot;comillas&quot;', 'Descripción correctiva escapada');
        assert(!html.includes('<img'), 'Correctivo no debe contener img');
        parsed = new DOMParser().parseFromString(html, 'text/html');
        assertEqual(parsed.querySelectorAll('img, script, b').length, 0, 'Correctivo sin etiquetas inyectadas');
        assertIncludes(parsed.body.textContent, "Proveedor 'X'", 'Texto legítimo del proveedor');
      } finally {
        Object.assign(preventive, originalPreventive);
        Object.assign(corrective, originalCorrective);
      }
    });

    await test('PDF: ventana emergente bloqueada muestra error y no rompe', () => {
      resetReports({ locality: 'Managua', costMonth: '2026-11' });
      toasts.length = 0;
      withBlockedPopup(() => ReportsModule.exportPDF());
      assert(toasts.some(toast => toast.type === 'error' && toast.message.includes('ventanas emergentes')), 'Debe informarse el bloqueo de ventanas emergentes');
    });

    await test('Pantalla, Excel y PDF comparten el mismo conjunto filtrado y total', () => {
      resetReports({ locality: 'Managua', costMonth: '2026-11' });
      const data = ReportsModule.getFilteredData();
      const costMap = ReportsModule._assetMaintenanceCostMap('2026-11');
      const criteria = ReportsModule._assetExportCriteria(data, costMap);
      assertEqual(criteria.locality, 'Managua', 'Criterio Localidad compartido');
      assertEqual(criteria.period, 'Noviembre 2026', 'Criterio Período compartido');
      assertEqual(criteria.records, 2, 'Registros compartidos');
      assertEqual(criteria.totalCost, 175, 'Total compartido');
      const screenCosts = tableRows().map(row => rowCells(row)[10]);
      assertIncludes(screenCosts[0], '100.00', 'Costo pantalla A1');
      assertIncludes(screenCosts[1], '75.00', 'Costo pantalla A2');
    });

    const passed = results.filter(result => result.pass).length;
    const failed = results.length - passed;
    const summary = document.getElementById('qa-summary');
    summary.className = failed === 0 ? 'pass' : 'fail';
    summary.textContent = failed === 0
      ? `✅ ${passed} pruebas completadas correctamente`
      : `❌ ${failed} de ${results.length} pruebas fallaron`;

    const list = document.getElementById('qa-results');
    list.innerHTML = '';
    results.forEach(result => {
      const item = document.createElement('div');
      item.className = `qa-test ${result.pass ? 'pass' : 'fail'}`;
      const name = document.createElement('div');
      name.className = 'qa-test-name';
      name.textContent = `${result.pass ? '✅' : '❌'} ${result.name}`;
      item.appendChild(name);
      if (!result.pass) {
        const error = document.createElement('div');
        error.className = 'qa-test-error';
        error.textContent = result.error;
        item.appendChild(error);
      }
      list.appendChild(item);
    });

    window.__QA_RESULTS__ = { passed, failed, results };
    console.log('[QA]', window.__QA_RESULTS__);
  }

  runTests().catch(error => {
    const summary = document.getElementById('qa-summary');
    summary.className = 'fail';
    summary.textContent = '❌ La suite de pruebas no pudo ejecutarse';
    const list = document.getElementById('qa-results');
    list.textContent = error && error.stack ? error.stack : String(error);
    window.__QA_RESULTS__ = { passed: 0, failed: 1, results: [{ name: 'Ejecución de la suite', pass: false, error: String(error) }] };
    console.error('[QA] Error fatal', error);
  });
})();
