import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { loadTsModule } from "./helpers/loadTs.mjs";

const root = process.cwd();
const require = createRequire(path.join(root, "package.json"));
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const sampleRecord = {
  id_registro: 42,
  id_verificada: 100,
  user_id: "u-1",
  fecha_subida: "2026-10-01T12:00:00Z",
  url_foto: "https://example.com/pat_1.jpg",
  nombre_actividad: "Instalación de PAT",
  nombre_localidad: "San José",
  nombre_detalle: "EST-01",
  nombre_grupo: "Postes",
  nombre_item: "RS",
  nombre_subestacion: "SE-01",
  comentario: "OK",
  ruta_archivo: "cenepa/frente_1/san_jose/pat_1.jpg",
  nombre_archivo: "pat_1.jpg",
  bucket: "user-assets",
  latitud: -5.123456,
  longitud: -78.654321,
  id_proyecto: 1,
  id_frente: 2,
  id_localidad: 3,
  id_detalle: 1001,
  id_actividad: 501,
  nombre_proyecto: "Proyecto Cenepa",
  nombre_frente: "Frente Norte",
  total_imagenes: 2,
  imagenes: [
    { url: "https://example.com/pat_1.jpg", ruta: "cenepa/frente_1/san_jose/pat_1.jpg", nombre: "pat_1.jpg", orden: 1 },
    { url: "https://example.com/pat_2.jpg", ruta: "cenepa/frente_1/san_jose/pat_2.jpg", nombre: "pat_2.jpg", orden: 2 },
  ],
  cantidad: 1,
  ohms: 12.5,
  supervisor: 1,
  especialista: null,
  correo: "ing@cmp.pe",
};

const analyticsMod = loadTsModule("src/utils/recordsAnalytics.ts");

const mockCatalogFixture = {
  fronts: [{ ID_Frente: 2, ID_Proyecto: 1, Nombre_Frente: "Frente Norte" }],
  localities: [{ ID_Localidad: 3, ID_Frente: 2, Nombre_Localidad: "San José" }],
  activities: [
    { ID_Actividad: 501, Nombre_Actividad: "Instalación de PAT", Grupo: "Postes", Item: "RS", Categoria: null },
    { ID_Actividad: 502, Nombre_Actividad: "Excavación", Grupo: "Obras Civiles", Item: "RS", Categoria: null },
  ],
  details: [
    { ID_DetallesActividad: 1001, ID_Actividad: 501, ID_Localidad: 3, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "EST-01", Subestacion: "SE-01" },
    { ID_DetallesActividad: 1002, ID_Actividad: 501, ID_Localidad: 3, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "EST-02", Subestacion: "SE-01" },
    { ID_DetallesActividad: 1003, ID_Actividad: 502, ID_Localidad: 3, Latitud: -5.1, Longitud: -78.1, Nombre_Detalle: "OC-01", Subestacion: "SE-01" },
  ],
};

const uiMocks = {
  dataService: {
    resolveFileName: (nombre, ruta, url, fallbackBase = "archivo", fallbackExt = "jpg") => {
      if (nombre && /\.[a-zA-Z0-9]{2,5}$/.test(nombre.trim())) return nombre.trim();
      if (ruta) {
        const p = ruta.split("/").pop()?.split("?")[0];
        if (p && /\.[a-zA-Z0-9]{2,5}$/.test(p)) return decodeURIComponent(p);
      }
      if (url) {
        const u = url.split("?")[0].split("/").pop();
        if (u && /\.[a-zA-Z0-9]{2,5}$/.test(u)) return decodeURIComponent(u);
      }
      return `${fallbackBase}.${fallbackExt}`;
    },
  },
  useRecordsAnalytics: {
    useRecordsAnalytics: (records, scope, options = {}) => ({
      summary: analyticsMod.computeRecordsAnalytics(mockCatalogFixture, records, scope, options),
      isLoadingCatalog: false,
      isLoadingBudget: false,
      hasBudgetData: false,
      budgetError: null,
      reloadBudgetData: () => {},
    }),
  },
};

const { FilterSelect } = loadTsModule("src/features/reportFlow/components/FilterSelect.tsx");
const { ActivityDynamicFields } = loadTsModule("src/features/reportFlow/components/ActivityDynamicFields.tsx");
const { SelectionScreen } = loadTsModule("src/features/reportFlow/screens/SelectionScreen.tsx");
const { PhotoEditModal } = loadTsModule("src/features/reportFlow/components/PhotoEditModal.tsx");
const { RecordsKpiCards } = loadTsModule("src/features/reportFlow/components/RecordsKpiCards.tsx");
const { CategoryProgressChart } = loadTsModule("src/features/reportFlow/components/CategoryProgressChart.tsx");
const { UserGalleryScreen } = loadTsModule("src/features/reportFlow/screens/UserGalleryScreen.tsx", uiMocks);

describe("Componentes UI compartidos (SSR)", () => {
  it("renderiza FilterSelect, ActivityDynamicFields, SelectionScreen y PhotoEditModal", () => {
    const filterHtml = renderToStaticMarkup(
      React.createElement(FilterSelect, {
        label: "Proyecto",
        value: "1",
        options: [{ value: "1", label: "Cenepa" }],
        onChange: () => {},
        placeholder: "Todos",
      })
    );
    assert.ok(filterHtml.includes("Cenepa") && filterHtml.includes("Proyecto"));

    const patHtml = renderToStaticMarkup(
      React.createElement(ActivityDynamicFields, {
        isPatActivity: true,
        isSeleccion: null,
        value: "15.2",
        onChange: () => {},
        showHints: true,
      })
    );
    assert.ok(patHtml.includes("Instalación PAT: Ingresar Ohms"));

    const screenHtml = renderToStaticMarkup(
      React.createElement(SelectionScreen, {
        title: "Seleccionar estructura",
        searchValue: "EST-01",
        onSearchChange: () => {},
        searchPlaceholder: "Filtrar por estructura...",
        items: [{ id: "EST-01", label: "EST-01", subtitle: "SE-01", code: "RS" }],
        onSelect: () => {},
      })
    );
    assert.ok(screenHtml.includes("Seleccionar estructura") && screenHtml.includes("SE-01"));

    const modalHtml = renderToStaticMarkup(
      React.createElement(PhotoEditModal, {
        open: true,
        previewUrl: "https://example.com/foto.jpg",
        comment: "Obs",
        latitud: -5.1,
        longitud: -78.2,
        Actividad: "Instalación de PAT",
        Grupo: "PAT",
        especificacion: "10",
        onLatitudChange: () => {},
        onLongitudChange: () => {},
        onEspecificacionChange: () => {},
        onCommentChange: () => {},
        onFileSelect: () => {},
        onClose: () => {},
        onSave: () => {},
        isSaving: true,
      })
    );
    assert.ok(modalHtml.includes("Guardando...") && modalHtml.includes("Editar Registro"));
  });
});

describe("Tablero KPI, Gráfico por Grupo y Explorador Drive (SSR)", () => {
  const baseGallery = {
    selectedProjectId: null,
    selectedItem: null,
    selectedFrontId: null,
    selectedLocalityId: null,
    selectedSubstation: null,
    selectedStructure: null,
    selectedGroup: null,
    selectedActivityId: null,
    selectedRecordId: null,
    projects: [{ id: 1, name: "Proyecto Cenepa" }],
    items: ["RS"],
    fronts: [{ id: 2, name: "Frente Norte" }],
    localities: [{ id: 3, name: "San José" }],
    substations: ["SE-01"],
    structures: ["EST-01"],
    groups: ["Postes", "Obras Civiles"],
    activities: [{ id: 501, name: "Instalación de PAT" }],
    selectedProjectName: null,
    selectedFrontName: null,
    selectedLocalityName: null,
    selectedActivityName: null,
    filteredRecords: [sampleRecord],
    globalError: null,
    setSelectedRecordId: () => {},
    setSelectedProjectId: () => {},
    setSelectedItem: () => {},
    setSelectedFrontId: () => {},
    setSelectedLocalityId: () => {},
    setSelectedSubstation: () => {},
    setSelectedStructure: () => {},
    setSelectedGroup: () => {},
    setSelectedActivityId: () => {},
    clearFilters: () => {},
  };

  it("renderiza RecordsKpiCards y CategoryProgressChart con 0, 1 y múltiples grupos", () => {
    const summary = analyticsMod.computeRecordsAnalytics(mockCatalogFixture, [sampleRecord], {
      selectedProjectId: null,
      selectedItem: null,
      selectedFrontId: null,
      selectedLocalityId: null,
      selectedSubstation: null,
      selectedStructure: null,
      selectedGroup: null,
      selectedActivityId: null,
    });

    const kpiHtml = renderToStaticMarkup(
      React.createElement(RecordsKpiCards, {
        summary,
        scopeLabel: "Proyecto Cenepa",
      })
    );
    assert.ok(kpiHtml.includes("Resumen de Avance") && kpiHtml.includes("33.3%") && kpiHtml.includes("Calidad (Sup / Esp)"));

    const zeroHtml = renderToStaticMarkup(
      React.createElement(CategoryProgressChart, {
        groups: [],
        overallPercentage: 0,
        totalScheduled: 0,
        completedCount: 0,
        selectedGroup: null,
        onSelectGroup: () => {},
      })
    );
    assert.ok(zeroHtml.includes("Sin actividades programadas para este alcance."));

    const oneHtml = renderToStaticMarkup(
      React.createElement(CategoryProgressChart, {
        groups: [summary.groups[0]],
        overallPercentage: 50,
        totalScheduled: 2,
        completedCount: 1,
        selectedGroup: summary.groups[0].group,
        onSelectGroup: () => {},
      })
    );
    assert.ok(oneHtml.includes("<circle") && oneHtml.includes("Mostrar todos"));

    const budgetSummary = analyticsMod.computeRecordsAnalytics(
      mockCatalogFixture,
      [sampleRecord],
      {
        selectedProjectId: null,
        selectedItem: null,
        selectedFrontId: null,
        selectedLocalityId: null,
        selectedSubstation: null,
        selectedStructure: null,
        selectedGroup: null,
        selectedActivityId: null,
      },
      {
        mode: "budget",
        budgetDetails: [
          {
            id_detalle: 1001,
            id_localidad: 3,
            id_actividad: 501,
            unidad: "u",
            tipo_medicion: "conteo",
            cantidad: 2,
            costo_unitario: 500,
            monto_programado: 1000,
          },
          {
            id_detalle: 1003,
            id_localidad: 3,
            id_actividad: 502,
            unidad: "m3",
            tipo_medicion: "completitud",
            cantidad: 1.5,
            costo_unitario: 200,
            monto_programado: 300,
          },
        ],
      }
    );

    const budgetKpiHtml = renderToStaticMarkup(
      React.createElement(RecordsKpiCards, {
        summary: budgetSummary,
        scopeLabel: "Proyecto Cenepa",
        onModeChange: () => {},
        budgetWarning: "Sin conexión",
        onRetryBudget: () => {},
      })
    );
    assert.ok(
      budgetKpiHtml.includes("Financiero (S/)") &&
        budgetKpiHtml.includes("Físico") &&
        budgetKpiHtml.includes("Replanteo S/.") &&
        budgetKpiHtml.includes("Avance Financiero") &&
        budgetKpiHtml.includes("Saldo Pendiente") &&
        budgetKpiHtml.includes("S/ ") &&
        budgetKpiHtml.includes("Reintentar") &&
        !budgetKpiHtml.includes("de S/")
    );

    const budgetChartHtml = renderToStaticMarkup(
      React.createElement(CategoryProgressChart, {
        groups: budgetSummary.groups,
        overallPercentage: budgetSummary.overallPercentage,
        totalScheduled: budgetSummary.totalScheduled,
        completedCount: budgetSummary.completedCount,
        selectedGroup: null,
        onSelectGroup: () => {},
        mode: "budget",
      })
    );
    assert.ok(budgetChartHtml.includes("Avance financiero total") && budgetChartHtml.includes("S/ "));
  });

  it("renderiza el layout en 2 columnas con Drive en raíz y visor multi-archivo en localidad", () => {
    const rootHtml = renderToStaticMarkup(
      React.createElement(UserGalleryScreen, {
        records: [sampleRecord],
        isLoading: false,
        selectedRecordId: null,
        onSelectRecord: () => {},
        onDelete: () => {},
        onEdit: () => {},
        actualizarEstado: async () => {},
        gallery: baseGallery,
      })
    );
    assert.ok(rootHtml.includes("Proyectos (1)"));
    assert.ok(rootHtml.includes("Avance por Grupo"));
    assert.ok(rootHtml.includes("Explorador de Registros"));

    const detailHtml = renderToStaticMarkup(
      React.createElement(UserGalleryScreen, {
        records: [sampleRecord],
        isLoading: false,
        selectedRecordId: 42,
        onSelectRecord: () => {},
        onDelete: () => {},
        onEdit: () => {},
        actualizarEstado: async () => {},
        gallery: {
          ...baseGallery,
          selectedProjectId: 1,
          selectedProjectName: "Proyecto Cenepa",
          selectedFrontId: 2,
          selectedFrontName: "Frente Norte",
          selectedLocalityId: 3,
          selectedLocalityName: "San José",
          selectedGroup: "Postes",
        },
        isSupervisor: true,
        isEspecialista: true,
      })
    );
    assert.ok(detailHtml.includes("2 ARCHIVOS (1 REGISTROS)"));
    assert.ok(detailHtml.includes("Grupo: Postes"));
    assert.ok(detailHtml.includes("1 / 2") && detailHtml.includes("pat_1.jpg") && detailHtml.includes("pat_2.jpg"));
    assert.ok(detailHtml.includes("SUBESTACIÓN") && detailHtml.includes("SE-01"));
  });
});

describe("Invariantes estructurales de SIVEO", () => {
  it("mantiene PK singular, evita doble useReportFlow, conserva Mapa 3D y config de SW", () => {
    const gallerySrc = fs.readFileSync(
      path.join(root, "src/features/reportFlow/screens/UserGalleryScreen.tsx"),
      "utf8"
    );
    assert.ok(!gallerySrc.includes("useReportFlow()"));

    const repoSrc = fs.readFileSync(
      path.join(root, "src/repositories/records.repository.ts"),
      "utf8"
    );
    assert.ok(repoSrc.includes('"ID_RegistroImagen"'));
    assert.ok(!repoSrc.includes('"ID_RegistroImagenes"'));

    const mapFlowSrc = fs.readFileSync(path.join(root, "src/hooks/flow/useMapFlow.ts"), "utf8");
    assert.ok(mapFlowSrc.includes("is3DMode") && mapFlowSrc.includes("terrainTilesUrl"));

    const swSrc = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
    assert.ok(swSrc.includes("localhost") && swSrc.includes("/fonts/plus-jakarta-sans.woff2"));
  });
});
