/* ====================================================
   Fixture compartido para QA de Reportes
   ==================================================== */
window.QA_REPORTS_FIXTURE = {
  assets: [
    { id: 'a1', code: 'FL-001', type: 'Camión', brand: 'Volvo', model: 'FH', year: 2020, plate: 'M-001', serial: 'S1', location: 'Planta Norte', localidad: 'Managua', responsible: 'Ana', status: 'operativo', currentKm: 1000, currentHours: 0 },
    { id: 'a2', code: 'FL-002', type: 'Camioneta', brand: 'Toyota', model: 'Hilux', year: 2021, plate: 'M-002', serial: 'S2', location: 'Planta Sur', localidad: ' managua ', responsible: 'Luis', status: 'mantenimiento', currentKm: 0, currentHours: 50 },
    { id: 'a3', code: 'FL-003', type: 'Carro', brand: 'Nissan', model: 'Sentra', year: 2019, plate: 'M-003', serial: 'S3', location: 'Planta Norte', localidad: 'León', responsible: 'Ana', status: 'fuera', currentKm: 2000, currentHours: 0 },
    { id: 'a4', code: 'FL-004', type: 'Montacarga', brand: 'Hyster', model: 'H50', year: 2018, plate: '', serial: 'S4', location: 'Bodega Central', localidad: '', responsible: 'Pedro', status: 'operativo', currentKm: 0, currentHours: 100 },
    { id: 'a5', code: 'FL-005', type: 'Tractor', brand: 'John Deere', model: '5055', year: 2022, plate: 'M-005', serial: 'S5', location: 'Finca Sur', localidad: 'San José', responsible: 'María', status: 'operativo', currentKm: 0, currentHours: 10 },
    { id: 'a6', code: 'FL-006', type: 'Generador', brand: 'Caterpillar', model: 'DE33', year: 2017, plate: '', serial: 'S6', location: 'Bodega Central', localidad: null, responsible: '', status: 'operativo', currentKm: 0, currentHours: 5 },
  ],
  preventive: [
    { id: 'p1', assetId: 'a1', assetCode: 'FL-001', tipo: 'preventivo', lastDoneDate: '2026-11-15', cost: 100, lastDoneKm: 1000, techName: 'T1', observations: '', plant: 'Planta Norte' },
    { id: 'p2', assetId: 'a1', assetCode: 'FL-001', tipo: 'preventivo', lastDoneDate: '2026-10-01', cost: 50, lastDoneKm: 900, techName: 'T1', observations: '', plant: 'Planta Norte' },
    { id: 'p3', assetId: 'a2', assetCode: 'FL-002', tipo: 'preventivo', lastDoneDate: '2026-11-01', cost: 0, lastDoneKm: 500, techName: 'T2', observations: '', plant: 'Planta Sur' },
    { id: 'p4', assetId: 'a3', assetCode: 'FL-003', tipo: 'preventivo', lastDoneDate: '2026-09-30', cost: 25, lastDoneKm: 1500, techName: 'T3', observations: '', plant: 'Planta Norte' },
    { id: 'p5', assetId: 'a4', assetCode: 'FL-004', tipo: 'preventivo', lastDoneDate: '2026-11-30', cost: 10, lastDoneHours: 100, techName: 'T4', observations: '', plant: 'Bodega Central' },
    { id: 'p6', assetId: 'a5', assetCode: 'FL-005', tipo: 'preventivo', lastDoneDate: '2026-12-01', cost: 40, lastDoneHours: 10, techName: 'T5', observations: '', plant: 'Finca Sur' },
    { id: 'p7', assetId: 'a1', assetCode: 'FL-001', tipo: 'preventivo', lastDoneDate: '2026-11-31', cost: 5, lastDoneKm: 800, techName: 'T1', observations: '', plant: 'Planta Norte' },
    { id: 'p8', assetId: 'a1', assetCode: 'FL-001', tipo: 'preventivo', lastDoneDate: '', cost: 999, lastDoneKm: 700, techName: 'T1', observations: '', plant: 'Planta Norte' },
    { id: 'p9', assetId: 'a4', assetCode: 'FL-004', tipo: 'preventivo', lastDoneDate: '2026-10-31', cost: 7, lastDoneHours: 90, techName: 'T4', observations: '', plant: 'Bodega Central' },
    { id: 'p10', assetId: 'a1', assetCode: 'FL-001', tipo: 'preventivo', lastDoneDate: '2026-02-30', cost: 5, lastDoneKm: 600, techName: 'T1', observations: '', plant: 'Planta Norte' },
  ],
  corrective: [
    { id: 'c1', assetId: 'a1', assetCode: 'FL-001', tipo: 'correctivo', failureDate: '2026-11-10', repairDate: '2026-12-02', laborCost: 200, partsCost: 0, totalCost: 200, failureCategory: 'Motor', downtimeHours: 4, provider: 'P1', description: 'Falla' },
    { id: 'c2', assetId: 'a2', assetCode: 'FL-002', tipo: 'correctivo', failureDate: '2026-10-05', repairDate: '2026-11-20', laborCost: 50, partsCost: 25, totalCost: 75, failureCategory: 'Frenos', downtimeHours: 2, provider: 'P2', description: 'Frenos' },
    { id: 'c3', assetId: 'a3', assetCode: 'FL-003', tipo: 'correctivo', failureDate: '2026-11-30', repairDate: '2026-11-30', laborCost: 30, partsCost: 10, totalCost: 40, failureCategory: 'Eléctrico', downtimeHours: 3, provider: 'P3', description: 'Batería' },
    { id: 'c4', assetId: 'a5', assetCode: 'FL-005', tipo: 'correctivo', failureDate: '2026-12-01', repairDate: '2026-12-01', laborCost: 60, partsCost: 0, totalCost: 60, failureCategory: 'Hidráulico', downtimeHours: 5, provider: 'P4', description: 'Fuga' },
    { id: 'c5', assetId: 'a4', assetCode: 'FL-004', tipo: 'correctivo', failureDate: '2026-11-01', repairDate: '', laborCost: 80, partsCost: 0, totalCost: 80, failureCategory: 'Mecánico', downtimeHours: 6, provider: 'P5', description: 'Sin fecha financiera' },
    { id: 'c6', assetId: 'a1', assetCode: 'FL-001', tipo: 'correctivo', failureDate: '2026-11-01', repairDate: '2026-11-01', laborCost: 0, partsCost: 0, totalCost: 0, failureCategory: 'Preventivo', downtimeHours: 1, provider: 'P6', description: 'Costo cero' },
    { id: 'c7', assetId: 'a2', assetCode: 'FL-002', tipo: 'correctivo', failureDate: '2026-11-15', repairDate: '2026-11-15', laborCost: -10, partsCost: 20, totalCost: 10, failureCategory: 'Otro', downtimeHours: 2, provider: 'P7', description: 'Negativo' },
  ],
  settings: { currency: 'NIO', dateFormat: 'DD/MM/YYYY', alertDaysAhead: 7 },
};

window.QA_installReportsFixture = function installReportsFixture() {
  const fixture = JSON.parse(JSON.stringify(window.QA_REPORTS_FIXTURE));
  DB._cache = {
    assets: fixture.assets,
    preventive: fixture.preventive,
    corrective: fixture.corrective,
    audit: [], expenses: [], vehicles: [], drivers: [], alerts: [], documents: [],
    settings: fixture.settings,
  };
};
