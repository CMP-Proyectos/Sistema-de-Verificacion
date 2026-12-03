import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "./helpers/loadTs.mjs";

const text = loadTsModule("src/utils/text.ts");
const activity = loadTsModule("src/utils/activity.ts");
const hierarchy = loadTsModule("src/hooks/flow/catalogHierarchy.ts");
const reportSchema = loadTsModule("src/schema/reportSchema.ts");

describe("Utilidades de texto (text.ts)", () => {
  it("normaliza acentos, mayúsculas y espacios", () => {
    assert.equal(text.normalizeText("  Subestación ÁÉÍÓÚ  "), "subestacion aeiou");
    assert.equal(text.normalizeText(null), "");
  });

  it("maneja textos opcionales y sanitización de rutas", () => {
    assert.equal(text.normalizeOptionalText("   "), null);
    assert.equal(text.normalizeOptionalText("  SE-01 "), "SE-01");
    assert.equal(text.sanitizeName("Proyecto Línea #1 (Norte)"), "proyecto_linea_1_norte");
    assert.ok(text.sortByLabel("Árbol", "barco") < 0);
  });
});

describe("Reglas de actividades SIVEO (activity.ts)", () => {
  it("detecta actividades con cuadro de texto numérico (PAT, Conductores, Acometida)", () => {
    assert.equal(activity.isCuadroTexto({ Nombre_Actividad: "Instalación de PAT", Grupo: "PAT" }), true);
    assert.equal(activity.isCuadroTexto({ Nombre_Actividad: "Tendido", Grupo: "Conductores MT" }), true);
    assert.equal(activity.isCuadroTexto({ Nombre_Actividad: "Conexión", Grupo: "Acometida" }), true);
    assert.equal(activity.isCuadroTexto({ Nombre_Actividad: "Excavación", Grupo: "Postes" }), false);
  });

  it("retorna opciones de selección para Armados y Relleno de PAT", () => {
    const armados = activity.getOpcionesSeleccion({ Grupo: "Armados MT", Nombre_Actividad: "Montaje" });
    assert.equal(armados?.length, 2);
    assert.equal(armados?.[0].value, "tiene_alargador");

    const pat = activity.getOpcionesSeleccion({
      Grupo: "PAT",
      Nombre_Actividad: "Relleno y compactación de PAT",
    });
    assert.equal(pat?.length, 2);
    assert.equal(pat?.[1].value, "con_cemento");
    assert.equal(activity.getOpcionesSeleccion({ Grupo: "Postes", Nombre_Actividad: "Izaje" }), null);
  });

  it("exige coordenadas en actividades de poste y parsea valores Ohms", () => {
    assert.equal(activity.requiereCoordenadas({ Nombre_Actividad: "Izaje de Poste CAC" }), true);
    assert.equal(activity.requiereCoordenadas({ Nombre_Actividad: "Tendido de Conductor" }), false);
    assert.equal(activity.parseOhmsValue("12,5"), 12.5);
    assert.equal(activity.parseOhmsValue(" 8.75 "), 8.75);
    assert.equal(activity.parseOhmsValue(""), null);
    assert.equal(activity.parseOhmsValue("abc"), null);
  });
});

describe("Jerarquía del catálogo SIVEO (catalogHierarchy.ts)", () => {
  const fronts = [{ ID_Frente: 1, ID_Proyecto: 10, Nombre_Frente: "Frente Norte" }];
  const localities = [
    { ID_Localidad: 100, ID_Frente: 1, Nombre_Localidad: "San José de Cenepa" },
    { ID_Localidad: 101, ID_Frente: 1, Nombre_Localidad: "Santa Rosa" },
  ];
  const activities = [
    {
      ID_Actividad: 500,
      Nombre_Actividad: "Instalación de PAT",
      Grupo: "Puesta a Tierra",
      Item: "Redes Secundarias",
      Categoria: null,
    },
  ];
  const details = [
    {
      ID_DetallesActividad: 1000,
      ID_Actividad: 500,
      ID_Localidad: 100,
      Latitud: -5.1,
      Longitud: -78.2,
      Nombre_Detalle: "EST-01",
      Subestacion: "Subestación 01",
    },
    {
      ID_DetallesActividad: 1001,
      ID_Actividad: 500,
      ID_Localidad: 101,
      Latitud: -5.2,
      Longitud: -78.3,
      Nombre_Detalle: "EST-02",
      Subestacion: null,
    },
  ];

  it("filtra en orden Item -> Frente -> Localidad -> Subestación -> Estructura -> Grupo -> Actividad sin sensibilidad a tildes", () => {
    const snap = hierarchy.buildCatalogHierarchySnapshot({
      fronts,
      localities,
      activities,
      details,
      selectedItem: "Redes Secundarias",
      selectedFrontId: 1,
      selectedLocalityId: 100,
      selectedSubstation: "Subestación 01",
      selectedStructure: "EST-01",
      selectedGroup: "Puesta a Tierra",
      localitySearch: "jose",
      substationSearch: "subestacion",
      detailSearch: "est",
      groupSearch: "tierra",
    });

    assert.equal(snap.filteredLocalities.length, 1);
    assert.equal(snap.filteredLocalities[0].Nombre_Localidad, "San José de Cenepa");
    assert.equal(snap.hasSubstationsForCurrentSelection, true);
    assert.equal(snap.filteredSubstations.length, 1);
    assert.equal(snap.filteredStructures.length, 1);
    assert.equal(snap.filteredGroups.length, 1);
    assert.equal(snap.filteredActivities.length, 1);
  });

  it("detecta correctamente si una localidad tiene subestaciones en la sección activa", () => {
    const snap = hierarchy.buildCatalogHierarchySnapshot({
      fronts,
      localities,
      activities,
      details,
      selectedItem: "Redes Secundarias",
      selectedFrontId: null,
      selectedLocalityId: null,
      selectedSubstation: null,
      selectedStructure: null,
      selectedGroup: null,
    });

    assert.equal(
      hierarchy.hasSubstationsForLocalityInScope(snap.scopedDetails, "Redes Secundarias", 100),
      true
    );
    assert.equal(
      hierarchy.hasSubstationsForLocalityInScope(snap.scopedDetails, "Redes Secundarias", 101),
      false
    );
  });
});

describe("Validación de esquema de reportes (reportSchema.ts)", () => {
  const validPayload = {
    evidenceFiles: [new Blob(["img"], { type: "image/jpeg" })],
    sessionUser: {
      id: "123e4567-e89b-12d3-a456-426614174000",
      email: "ingeniero@cmp.pe",
    },
    selectedDetail: {
      ID_DetallesActividad: 10,
      Latitud: -5.12,
      Longitud: -78.34,
    },
    gpsLocation: { latitude: -5.12, longitude: -78.34 },
    note: "Poste verificado",
    projectInfo: {
      projectId: 1,
      frontId: 2,
      localityId: 3,
      activityName: "Izaje de Poste",
    },
    isAnalyzing: false,
    isOnline: true,
  };

  it("acepta un payload de reporte válido", () => {
    const result = reportSchema.safeValidateSaveReportInput(validPayload);
    assert.equal(result.success, true);
  });

  it("rechaza payloads sin imágenes, con más de 5 imágenes o correo inválido", () => {
    const noFiles = reportSchema.safeValidateSaveReportInput({
      ...validPayload,
      evidenceFiles: [],
    });
    assert.equal(noFiles.success, false);

    const tooManyFiles = reportSchema.safeValidateSaveReportInput({
      ...validPayload,
      evidenceFiles: new Array(6).fill(null).map(() => new Blob(["x"])),
    });
    assert.equal(tooManyFiles.success, false);

    const badEmail = reportSchema.safeValidateSaveReportInput({
      ...validPayload,
      sessionUser: { ...validPayload.sessionUser, email: "no-es-correo" },
    });
    assert.equal(badEmail.success, false);
  });
});
