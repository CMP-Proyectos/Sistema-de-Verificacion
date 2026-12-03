import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "./helpers/loadTs.mjs";

const authRouting = loadTsModule("src/hooks/flow/authRouting.ts");

const dataServiceMocks = {
  supabaseClient: {
    supabase: {},
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "test-key",
  },
  db_local: {
    db: {
      catalog_projects: { clear: async () => {} },
      catalog_fronts: { clear: async () => {} },
      catalog_localities: { clear: async () => {} },
      catalog_details: { clear: async () => {} },
      catalog_activities: { clear: async () => {} },
      history_cache: { clear: async () => {} },
      activity_properties_cache: { clear: async () => {} },
      pendingUploads: { clear: async () => {} },
    },
  },
};

const dataService = loadTsModule("src/services/dataService.ts", dataServiceMocks);

const offlineSync = loadTsModule("src/services/offlineSyncService.ts", {
  db_local: dataServiceMocks.db_local,
  "reports.repository": { saveReportOnline: async () => ({}) },
  logger: { logger: { error: () => {}, warn: () => {}, info: () => {} } },
});

describe("Ruteo de recuperación de contraseña (authRouting.ts)", () => {
  it("retorna estado falso de forma segura cuando no existe window", () => {
    const state = authRouting.getRecoveryUrlState();
    assert.deepEqual(state, {
      hasRecoveryQuery: false,
      hasRecoveryHash: false,
      hasRecoveryError: false,
    });
    assert.equal(authRouting.hasRecoveryContextInUrl(), false);
  });

  it("detecta parámetros de recovery y errores en window.location", () => {
    const previousWindow = globalThis.window;
    try {
      globalThis.window = {
        location: { search: "?recovery=1", hash: "#type=recovery" },
      };
      assert.equal(authRouting.hasRecoveryContextInUrl(), true);
      assert.deepEqual(authRouting.getRecoveryUrlState(), {
        hasRecoveryQuery: true,
        hasRecoveryHash: true,
        hasRecoveryError: false,
      });

      globalThis.window = {
        location: { search: "", hash: "#error=access_denied&error_code=otp_expired" },
      };
      assert.equal(authRouting.getRecoveryUrlState().hasRecoveryError, true);
      assert.equal(authRouting.hasRecoveryContextInUrl(), true);
    } finally {
      globalThis.window = previousWindow;
    }
  });
});

describe("Resolución de archivos, coordenadas y registros de mapa (dataService.ts)", () => {
  it("resuelve nombres de archivo desde Nombre_Archivo, Ruta_Archivo, URL o respaldo", () => {
    assert.equal(dataService.resolveFileName("poste_1.png", null, null), "poste_1.png");
    assert.equal(
      dataService.resolveFileName(null, "proyecto/frente/loc/foto_campo%201.jpg", null),
      "foto_campo 1.jpg"
    );
    assert.equal(
      dataService.resolveFileName(null, null, "https://cdn.test/bucket/doc.pdf?token=123"),
      "doc.pdf"
    );
    assert.equal(dataService.resolveFileName("sin_ext", null, null, "base", "jpg"), "sin_ext.jpg");
    assert.equal(dataService.resolveFileName(null, null, null, "registro_99", "jpg"), "registro_99.jpg");
  });

  it("valida coordenadas geográficas y filtra registros válidos para el mapa personal", () => {
    assert.equal(dataService.isValidCoordinate(-5.1, -78.2), true);
    assert.equal(dataService.isValidCoordinate(95, -78.2), false);
    assert.equal(dataService.isValidCoordinate(null, -78.2), false);

    const mapRecords = dataService.getUserMapRecords([
      {
        id_registro: 1,
        fecha_subida: "2026-10-01",
        url_foto: "https://example.com/1.jpg",
        nombre_actividad: "Poste",
        nombre_localidad: "Loc 1",
        nombre_detalle: "P-1",
        comentario: null,
        ruta_archivo: "r1.jpg",
        bucket: "user-assets",
        latitud: -5.1,
        longitud: -78.2,
        cantidad: 1,
        supervisor: null,
        especialista: null,
        correo: null,
      },
      {
        id_registro: 2,
        fecha_subida: "2026-10-01",
        url_foto: "https://example.com/2.jpg",
        nombre_actividad: "Poste",
        nombre_localidad: "Loc 1",
        nombre_detalle: "P-2",
        comentario: null,
        ruta_archivo: "r2.jpg",
        bucket: "user-assets",
        latitud: null,
        longitud: null,
        cantidad: 1,
        supervisor: null,
        especialista: null,
        correo: null,
      },
    ]);

    assert.equal(mapRecords.length, 1);
    assert.equal(mapRecords[0].id_registro, 1);
    assert.equal(mapRecords[0].source, "mine");
  });
});

describe("Cola offline multi-imagen (offlineSyncService.ts)", () => {
  it("construye el payload pendiente conservando blobs, rutas, nombres, tipos y especificación", () => {
    const file1 = new Blob(["img1"], { type: "image/jpeg" });
    const file2 = new Blob(["img2"], { type: "image/png" });

    const payload = offlineSync.createPendingReportPayload({
      timestamp: 1700000000,
      bucketName: "user-assets",
      evidenceFiles: [
        { file: file1, fileName: "poste_1.jpg", path: "proy/frente/loc/poste_1.jpg", fileType: "image/jpeg" },
        { file: file2, fileName: "poste_2.png", path: "proy/frente/loc/poste_2.png", fileType: "image/png" },
      ],
      userId: "user-uuid",
      detailId: 55,
      lat: -5.15,
      lng: -78.25,
      comment: "Registro offline",
      ohms: "tiene_alargador",
    });

    assert.equal(payload.evidenceBlobs?.length, 2);
    assert.deepEqual(payload.fileTypes, ["image/jpeg", "image/png"]);
    assert.deepEqual(payload.meta.fileNames, ["poste_1.jpg", "poste_2.png"]);
    assert.deepEqual(payload.meta.fullPaths, [
      "proy/frente/loc/poste_1.jpg",
      "proy/frente/loc/poste_2.png",
    ]);
    assert.equal(payload.meta.ohms, "tiene_alargador");
    assert.equal(payload.meta.detailId, 55);
  });
});
