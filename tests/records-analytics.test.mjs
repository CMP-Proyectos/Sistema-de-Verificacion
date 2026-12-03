import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "./helpers/loadTs.mjs";

const analytics = loadTsModule("src/utils/recordsAnalytics.ts");
const chart = loadTsModule("src/features/reportFlow/components/CategoryProgressChart.tsx");

const emptyScope = {
  selectedProjectId: null,
  selectedItem: null,
  selectedFrontId: null,
  selectedLocalityId: null,
  selectedSubstation: null,
  selectedStructure: null,
  selectedGroup: null,
  selectedActivityId: null,
};

const sampleFronts = [
  { ID_Frente: 1, ID_Proyecto: 10, Nombre_Frente: "Frente Norte" },
  { ID_Frente: 2, ID_Proyecto: 20, Nombre_Frente: "Frente Sur" },
];

const sampleLocalities = [
  { ID_Localidad: 100, ID_Frente: 1, Nombre_Localidad: "San José" },
  { ID_Localidad: 101, ID_Frente: 1, Nombre_Localidad: "Santa Rosa" },
  { ID_Localidad: 200, ID_Frente: 2, Nombre_Localidad: "Villa Sol" },
];

const sampleGroups = [
  "Obras Civiles",
  "Postes",
  "Armados",
  "Conductores",
  "Acometidas",
  "Puesta a Tierra",
  "Subestaciones",
];

const sampleActivities = sampleGroups.map((grp, idx) => ({
  ID_Actividad: 500 + idx,
  Nombre_Actividad: `Actividad ${grp}`,
  Grupo: grp,
  Item: idx < 4 ? "Redes Primarias" : "Redes Secundarias",
  Categoria: "General",
}));

const sampleDetails = [
  { ID_DetallesActividad: 1001, ID_Actividad: 501, ID_Localidad: 100, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "P-01", Subestacion: "SE-01" },
  { ID_DetallesActividad: 1002, ID_Actividad: 501, ID_Localidad: 100, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "P-02", Subestacion: "SE-01" },
  { ID_DetallesActividad: 1003, ID_Actividad: 500, ID_Localidad: 100, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "OC-01", Subestacion: "SE-01" },
  { ID_DetallesActividad: 1004, ID_Actividad: 502, ID_Localidad: 101, Latitud: -5.2, Longitud: -78.2, Nombre_Detalle: "A-01", Subestacion: "SE-02" },
  { ID_DetallesActividad: 1005, ID_Actividad: 503, ID_Localidad: 101, Latitud: -5.2, Longitud: -78.2, Nombre_Detalle: "C-01", Subestacion: "SE-02" },
  { ID_DetallesActividad: 1006, ID_Actividad: 504, ID_Localidad: 101, Latitud: -5.2, Longitud: -78.2, Nombre_Detalle: "AC-01", Subestacion: "SE-02" },
  { ID_DetallesActividad: 1007, ID_Actividad: 505, ID_Localidad: 101, Latitud: -5.2, Longitud: -78.2, Nombre_Detalle: "PAT-01", Subestacion: "SE-02" },
  { ID_DetallesActividad: 1008, ID_Actividad: 506, ID_Localidad: 101, Latitud: -5.2, Longitud: -78.2, Nombre_Detalle: "SE-01", Subestacion: "SE-02" },
  { ID_DetallesActividad: 2001, ID_Actividad: 501, ID_Localidad: 200, Latitud: -5.3, Longitud: -78.3, Nombre_Detalle: "P-03", Subestacion: null },
];

const baseRecord = {
  user_id: "u1",
  fecha_subida: "2026-10-01T10:00:00Z",
  url_foto: "https://example.com/1.jpg",
  ruta_archivo: "p1/f1/sj/1.jpg",
  nombre_archivo: "1.jpg",
  bucket: "user-assets",
  latitud: -5.1,
  longitud: -78.1,
  id_proyecto: 10,
  id_frente: 1,
  id_localidad: 100,
  nombre_proyecto: "Proyecto Cenepa",
  nombre_frente: "Frente Norte",
  nombre_localidad: "San José",
  nombre_subestacion: "SE-01",
  nombre_item: "Redes Primarias",
  total_imagenes: 1,
  imagenes: [],
  cantidad: 1,
  ohms: null,
  correo: "ing@cmp.pe",
};

const sampleRecords = [
  {
    ...baseRecord,
    id_registro: 1,
    id_verificada: 11,
    id_detalle: 1001,
    id_actividad: 501,
    nombre_actividad: "Actividad Postes",
    nombre_detalle: "P-01",
    nombre_grupo: "Postes",
    comentario: "Foto 1",
    supervisor: 1,
    especialista: null,
  },
  {
    ...baseRecord,
    id_registro: 2,
    id_verificada: 12,
    id_detalle: 1001,
    id_actividad: 501,
    nombre_actividad: "Actividad Postes",
    nombre_detalle: "P-01",
    nombre_grupo: "Postes",
    comentario: "Foto 2 mismo detalle",
    supervisor: 0,
    especialista: 1,
  },
  {
    ...baseRecord,
    id_registro: 3,
    id_verificada: 13,
    id_detalle: 1003,
    id_actividad: 500,
    nombre_actividad: "Actividad Obras Civiles",
    nombre_detalle: "OC-01",
    nombre_grupo: "Obras Civiles",
    comentario: "Obra civil ok",
    supervisor: 1,
    especialista: 1,
  },
];

const catalogFixture = {
  fronts: sampleFronts,
  localities: sampleLocalities,
  details: sampleDetails,
  activities: sampleActivities,
};

describe("Analítica de avance por Grupo (recordsAnalytics.ts)", () => {
  it("agrupa las 7 categorías/grupos y deduplica múltiples registros sobre un mismo ID_DetallesActividad", () => {
    const summary = analytics.computeRecordsAnalytics(catalogFixture, sampleRecords, emptyScope);

    assert.equal(summary.groups.length, 7);
    assert.equal(summary.totalScheduled, 9);
    assert.equal(summary.completedCount, 2);
    assert.equal(summary.pendingCount, 7);
    assert.equal(summary.verifiedSupervisorCount, 2);
    assert.equal(summary.verifiedSpecialistCount, 2);
    assert.equal(summary.verifiedEitherCount, 3);
  });

  it("calcula avance parcial por localidad (1 de 2 Postes = 50%, 1 de 1 Obras Civiles = 100%)", () => {
    const summary = analytics.computeRecordsAnalytics(catalogFixture, sampleRecords, {
      ...emptyScope,
      selectedProjectId: 10,
      selectedFrontId: 1,
      selectedLocalityId: 100,
    });

    assert.equal(summary.groups.length, 2);
    const postes = summary.groups.find((g) => g.group === "Postes");
    const obras = summary.groups.find((g) => g.group === "Obras Civiles");

    assert.equal(postes?.completed, 1);
    assert.equal(postes?.total, 2);
    assert.equal(postes?.percentage, 50);
    assert.equal(obras?.percentage, 100);
    assert.equal(summary.overallPercentage.toFixed(1), "66.7");
  });

  it("mantiene visibles los grupos hermanos en el gráfico mientras acota los KPIs al seleccionar un Grupo", () => {
    const summary = analytics.computeRecordsAnalytics(catalogFixture, sampleRecords, {
      ...emptyScope,
      selectedProjectId: 10,
      selectedFrontId: 1,
      selectedLocalityId: 100,
      selectedGroup: "Postes",
    });

    assert.equal(summary.groups.length, 2);
    assert.equal(summary.totalScheduled, 2);
    assert.equal(summary.completedCount, 1);
    assert.equal(summary.overallPercentage, 50);
    assert.equal(summary.totalRecordsCount, 2);
  });

  it("maneja alcances vacíos y formateo de métricas para modo actividades y futuro modo presupuesto", () => {
    const emptySummary = analytics.computeRecordsAnalytics(catalogFixture, sampleRecords, {
      ...emptyScope,
      selectedProjectId: 9999,
    });
    assert.equal(emptySummary.groups.length, 0);
    assert.equal(emptySummary.overallPercentage, 0);

    assert.equal(analytics.formatMetricValue(1250, "activities"), "1,250");
    assert.ok(analytics.formatMetricValue(1250.5, "budget").startsWith("S/ "));
  });
});

describe("Geometría radial del gráfico circular (CategoryProgressChart.tsx)", () => {
  it("corrige el radio proporcional al área para 0%, 50% y 100%", () => {
    const r0 = chart.computeAreaCorrectedRadius(0, 42, 136);
    const r100 = chart.computeAreaCorrectedRadius(100, 42, 136);
    const r50 = chart.computeAreaCorrectedRadius(50, 42, 136);

    assert.equal(r0, 42);
    assert.equal(r100, 136);
    assert.ok(Math.abs(r50 - Math.sqrt((42 * 42 + 136 * 136) / 2)) < 1e-6);
  });

  it("genera comandos de arco SVG válidos incluyendo largeArcFlag > 180°", () => {
    const smallArc = chart.describeAnnularSector(160, 160, 42, 136, 0, 90);
    assert.ok(smallArc.startsWith("M ") && smallArc.includes("A 136 136 0 0 1") && smallArc.endsWith("Z"));

    const largeArc = chart.describeAnnularSector(160, 160, 42, 136, 0, 220);
    assert.ok(largeArc.includes("A 136 136 0 1 1"));
  });
});
