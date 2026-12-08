import React, { useMemo, useState, useEffect } from "react";
import { styles } from "../../../theme/styles";
import type { UserRecord } from "../../../types/records.types";
import { resolveFileName } from "../../../services/dataService";
import type { UseGalleryFlowResult } from "../../../hooks/flow/useGalleryFlow";
import { FilterSelect } from "../components/FilterSelect";
import { useRecordsAnalytics } from "../../../hooks/flow/useRecordsAnalytics";
import type { AnalyticsMetricMode } from "../../../utils/recordsAnalytics";
import { RecordsKpiCards } from "../components/RecordsKpiCards";
import { CategoryProgressChart } from "../components/CategoryProgressChart";

interface Props {
  records: UserRecord[];
  isLoading: boolean;
  selectedRecordId: number | null;
  onSelectRecord: (id: number | null) => void;
  onDelete: (rec: UserRecord) => void;
  onEdit: () => void;
  actualizarEstado: (
    idRegistro: number,
    tipoColumna: "Supervisor" | "Especialista",
    valorActual: number | null
  ) => Promise<void>;
  gallery: UseGalleryFlowResult;
  isSupervisor?: boolean;
  isEspecialista?: boolean;
}

type GalleryFileItem = {
  id: string;
  record: UserRecord;
  fileName: string;
  fileUrl: string;
  filePath: string;
  orden: number;
  fileIndex: number;
  extension: string;
};

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"]);

const isImageExtension = (ext: string) => IMAGE_EXTENSIONS.has(ext.toLowerCase());

export const UserGalleryScreen = ({
  records,
  isLoading,
  selectedRecordId,
  onSelectRecord,
  onDelete,
  onEdit,
  actualizarEstado,
  gallery,
  isSupervisor = false,
  isEspecialista = false,
}: Props) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [selectedDetailFileIndex, setSelectedDetailFileIndex] = useState(0);
  const [isChartExpandedMobile, setIsChartExpandedMobile] = useState(true);
  const [metricMode, setMetricMode] = useState<AnalyticsMetricMode>("budget");
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(min-width: 1024px)").matches;
    }
    return true;
  });
  const [viewMode, setViewMode] = useState<"list" | "grid">(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem("gallery_view_mode");
      if (saved === "list" || saved === "grid") return saved;
    }
    return "list";
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  const handleViewModeChange = (mode: "list" | "grid") => {
    setViewMode(mode);
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem("gallery_view_mode", mode);
    }
  };

  useEffect(() => {
    if (selectedRecordId === null) {
      setSelectedDetailFileIndex(0);
    }
  }, [selectedRecordId]);

  const {
    summary,
    isLoadingCatalog,
    isLoadingBudget = false,
    hasBudgetData = false,
    budgetError = null,
    reloadBudgetData,
  } = useRecordsAnalytics(
    records,
    {
      selectedProjectId: gallery.selectedProjectId,
      selectedItem: gallery.selectedItem,
      selectedFrontId: gallery.selectedFrontId,
      selectedLocalityId: gallery.selectedLocalityId,
      selectedSubstation: gallery.selectedSubstation,
      selectedStructure: gallery.selectedStructure,
      selectedGroup: gallery.selectedGroup,
      selectedActivityId: gallery.selectedActivityId,
    },
    {
      mode: metricMode,
    }
  );

  const isLoadingMetrics =
    isLoadingCatalog || (metricMode === "budget" && isLoadingBudget && !hasBudgetData);

  const filteredRecords = gallery.filteredRecords;

  const filteredFiles = useMemo<GalleryFileItem[]>(() => {
    const list: GalleryFileItem[] = [];

    filteredRecords.forEach((rec) => {
      if (rec.imagenes && rec.imagenes.length > 0) {
        rec.imagenes.forEach((img, idx) => {
          const fileName = resolveFileName(
            img.nombre,
            img.ruta,
            img.url,
            rec.nombre_localidad
              ? `${rec.nombre_localidad}_${rec.id_registro}_${img.orden || idx + 1}`
              : `archivo_${rec.id_registro}_${img.orden || idx + 1}`,
            "jpg"
          );
          const extension = fileName.split(".").pop()?.toLowerCase() || "";
          list.push({
            id: `${rec.id_registro}_${img.orden || idx + 1}_${fileName}_${idx}`,
            record: rec,
            fileName,
            fileUrl: img.url,
            filePath: img.ruta,
            orden: img.orden || idx + 1,
            fileIndex: idx,
            extension,
          });
        });
      } else if (rec.url_foto || rec.ruta_archivo) {
        const fileName = resolveFileName(
          rec.nombre_archivo,
          rec.ruta_archivo,
          rec.url_foto,
          rec.nombre_localidad ? `${rec.nombre_localidad}_${rec.id_registro}_1` : `registro_${rec.id_registro}`,
          "jpg"
        );
        const extension = fileName.split(".").pop()?.toLowerCase() || "";
        list.push({
          id: `${rec.id_registro}_1_${fileName}`,
          record: rec,
          fileName,
          fileUrl: rec.url_foto || "",
          filePath: rec.ruta_archivo || "",
          orden: 1,
          fileIndex: 0,
          extension,
        });
      }
    });

    return list;
  }, [filteredRecords]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredFiles.length, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedFiles = useMemo(() => {
    const start = (validCurrentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredFiles.slice(start, end);
  }, [filteredFiles, validCurrentPage, itemsPerPage]);

  const projectOptions = gallery.projects.map((project) => ({
    value: String(project.id),
    label: project.name,
  }));

  const itemOptions = gallery.items.map((item) => ({ value: item, label: item }));

  const frontOptions = gallery.fronts
    .filter((front) => front.id !== null)
    .map((front) => ({
      value: String(front.id),
      label: front.name,
    }));

  const localityOptions = gallery.localities
    .filter((locality) => locality.id !== null)
    .map((locality) => ({
      value: String(locality.id),
      label: locality.name,
    }));

  const substationOptions = gallery.substations.map((substation) => ({
    value: substation,
    label: substation,
  }));

  const structureOptions = gallery.structures.map((structure) => ({
    value: structure,
    label: structure,
  }));

  const groupOptions = gallery.groups.map((group) => ({ value: group, label: group }));

  const activityOptions = gallery.activities
    .filter((activity) => activity.id !== null)
    .map((activity) => ({
      value: String(activity.id),
      label: activity.name,
    }));

  const buildCombinedLabel = (...values: (string | null | undefined)[]) => {
    const filteredValues = values.map((value) => value?.trim()).filter(Boolean);
    return filteredValues.length > 0 ? filteredValues.join(" - ") : "Sin información";
  };

  const getPrimaryRecordLabel = (record: UserRecord) =>
    buildCombinedLabel(record.nombre_grupo, record.nombre_detalle);

  const getActivityDetailLabel = (record: UserRecord) =>
    buildCombinedLabel(record.nombre_actividad, record.nombre_detalle);

  const getVerificado = (numero: number | null) => {
    if (numero === 1) return "Verificado";
    if (numero === 0) return "No verificado";
    return "Sin verificar";
  };

  const handleToggleVerificacion = async (
    idRegistro: number,
    tipo: "Supervisor" | "Especialista",
    valorActual: number | null
  ) => {
    try {
      await actualizarEstado(idRegistro, tipo, valorActual);
      alert(`Estado de ${tipo} actualizado correctamente`);
    } catch {
      alert("Hubo un error al actualizar el estado");
    }
  };

  const openRecordAtFile = (recordId: number, fileIndex: number) => {
    setSelectedDetailFileIndex(Math.max(0, fileIndex));
    onSelectRecord(recordId);
  };

  useEffect(() => {
    console.info("[records] UserGalleryScreen render", {
      isLoading,
      renderedCount: filteredRecords.length,
      filesCount: filteredFiles.length,
      selectedRecordId,
    });
  }, [isLoading, filteredRecords.length, filteredFiles.length, selectedRecordId]);

  // Jerarquía de carpetas tipo Drive alineada a la ruta física de SIVEO:
  // Proyecto / Frente / Localidad -> Archivos
  // Si el usuario aplica directamente un filtro más específico (Sección, Subestación,
  // Estructura, Grupo o Actividad), mostramos directamente los archivos filtrados.
  const hasSpecificSubFilter = Boolean(
    gallery.selectedLocalityId ||
      gallery.selectedItem ||
      gallery.selectedSubstation ||
      gallery.selectedStructure ||
      gallery.selectedGroup ||
      gallery.selectedActivityId
  );

  const scopeLabelParts = [
    gallery.selectedProjectName,
    gallery.selectedFrontName,
    gallery.selectedLocalityName,
  ].filter(Boolean);
  const scopeLabel =
    scopeLabelParts.length > 0 ? scopeLabelParts.join(" / ") : "Todos los proyectos";

  const currentFolderLevel = useMemo(() => {
    if (hasSpecificSubFilter) return null;
    if (gallery.selectedFrontId) {
      return {
        level: "Localidades",
        items: localityOptions,
        onSelect: (val: string) => gallery.setSelectedLocalityId(Number(val)),
      };
    }
    if (gallery.selectedProjectId) {
      return {
        level: "Frentes",
        items: frontOptions,
        onSelect: (val: string) => gallery.setSelectedFrontId(Number(val)),
      };
    }
    return {
      level: "Proyectos",
      items: projectOptions,
      onSelect: (val: string) => gallery.setSelectedProjectId(Number(val)),
    };
  }, [
    hasSpecificSubFilter,
    gallery,
    localityOptions,
    frontOptions,
    projectOptions,
  ]);

  const breadcrumbParts: { name: string; onClick?: () => void }[] = [];
  if (
    gallery.selectedProjectId ||
    gallery.selectedFrontId ||
    gallery.selectedLocalityId ||
    hasSpecificSubFilter
  ) {
    breadcrumbParts.push({
      name: "Proyectos",
      onClick: () => gallery.clearFilters(),
    });
  }
  if (gallery.selectedProjectId) {
    breadcrumbParts.push({
      name: gallery.selectedProjectName || "Proyecto",
      onClick:
        gallery.selectedFrontId || gallery.selectedLocalityId || hasSpecificSubFilter
          ? () => {
              gallery.setSelectedFrontId(null);
              gallery.setSelectedLocalityId(null);
              gallery.setSelectedItem(null);
              gallery.setSelectedSubstation(null);
              gallery.setSelectedStructure(null);
              gallery.setSelectedGroup(null);
              gallery.setSelectedActivityId(null);
            }
          : undefined,
    });
  }
  if (gallery.selectedFrontId) {
    breadcrumbParts.push({
      name: gallery.selectedFrontName || "Frente",
      onClick:
        gallery.selectedLocalityId ||
        gallery.selectedItem ||
        gallery.selectedSubstation ||
        gallery.selectedStructure ||
        gallery.selectedGroup ||
        gallery.selectedActivityId
          ? () => {
              gallery.setSelectedLocalityId(null);
              gallery.setSelectedItem(null);
              gallery.setSelectedSubstation(null);
              gallery.setSelectedStructure(null);
              gallery.setSelectedGroup(null);
              gallery.setSelectedActivityId(null);
            }
          : undefined,
    });
  }
  if (gallery.selectedLocalityId) {
    breadcrumbParts.push({
      name: gallery.selectedLocalityName || "Localidad",
      onClick: undefined,
    });
  }

  const renderDetail = () => {
    const rec = filteredRecords.find((r) => r.id_registro === selectedRecordId);
    if (!rec) return null;

    const proyectoStr =
      rec.nombre_proyecto ||
      (rec.bucket ? rec.bucket.replace(/_/g, " ").toUpperCase() : "GENERAL");
    const primaryLabel = getPrimaryRecordLabel(rec);
    const activityDetailLabel = getActivityDetailLabel(rec);

    const recFiles =
      rec.imagenes && rec.imagenes.length > 0
        ? rec.imagenes
        : rec.url_foto || rec.ruta_archivo
          ? [
              {
                url: rec.url_foto || "",
                ruta: rec.ruta_archivo || "",
                nombre: rec.nombre_archivo || `registro_${rec.id_registro}.jpg`,
                orden: 1,
              },
            ]
          : [];

    const safeFileIndex =
      selectedDetailFileIndex >= 0 && selectedDetailFileIndex < recFiles.length
        ? selectedDetailFileIndex
        : 0;
    const activeFile = recFiles[safeFileIndex] || recFiles[0];
    const activeFileName = activeFile
      ? resolveFileName(activeFile.nombre, activeFile.ruta, activeFile.url)
      : "";
    const activeExt = activeFileName.split(".").pop()?.toLowerCase() || "";
    const isActivePdf = activeExt === "pdf";
    const isActiveImage = isImageExtension(activeExt) || (!activeExt && Boolean(activeFile?.url));

    return (
      <div style={styles.detailOverlay}>
        <div style={styles.detailHeader}>
          <div style={{ flex: 1 }}>
            <span
              style={{
                fontSize: "11px",
                color: "#64748B",
                textTransform: "uppercase",
                display: "block",
                fontWeight: "700",
              }}
            >
              REGISTRO SELECCIONADO
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: "16px",
                color: "#0F172A",
                fontWeight: "700",
                lineHeight: "1.2",
              }}
            >
              {primaryLabel}
            </h3>
            {rec.nombre_actividad && (
              <div style={{ marginTop: "4px", fontSize: "12px", color: "#64748B" }}>
                {rec.nombre_actividad}
              </div>
            )}
          </div>
          <button onClick={() => onSelectRecord(null)} style={styles.backArrowBtn}>
            {"<-"}
          </button>
        </div>

        <div style={styles.detailContent}>
          <div
            style={{
              backgroundColor: "#F1F5F9",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              marginBottom: recFiles.length > 1 ? "12px" : "24px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              minHeight: "250px",
              padding: "16px",
              position: "relative",
            }}
          >
            {recFiles.length > 1 && (
              <div
                style={{
                  position: "absolute",
                  top: "12px",
                  right: "12px",
                  backgroundColor: "rgba(15, 23, 42, 0.82)",
                  color: "#FFFFFF",
                  borderRadius: "999px",
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: "700",
                }}
              >
                {safeFileIndex + 1} / {recFiles.length}
              </div>
            )}

            {activeFile?.url ? (
              isActiveImage ? (
                <img
                  src={activeFile.url}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "50vh",
                    objectFit: "contain",
                    borderRadius: "4px",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                  alt={activeFileName || "Evidencia"}
                />
              ) : isActivePdf ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "14px",
                    textAlign: "center",
                    padding: "24px",
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "12px",
                      backgroundColor: "#FEE2E2",
                      color: "#DC2626",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "18px",
                      fontWeight: "800",
                      border: "1px solid #FECACA",
                    }}
                  >
                    PDF
                  </div>
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: "600",
                      color: "#1E293B",
                      maxWidth: "320px",
                      wordBreak: "break-all",
                    }}
                  >
                    {activeFileName}
                  </span>
                  <a
                    href={activeFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...styles.btnPrimary,
                      margin: 0,
                      textDecoration: "none",
                      padding: "8px 16px",
                      fontSize: "13px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      width: "auto",
                    }}
                  >
                    Abrir Documento PDF
                  </a>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "14px",
                    textAlign: "center",
                    padding: "24px",
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "12px",
                      backgroundColor: "#F1F5F9",
                      color: "#64748B",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #CBD5E1",
                    }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 2H6C4.9 2 4.01 2.9 4.01 4L4 20C4 21.1 4.89 22 5.99 22H18C19.1 22 20 21.1 20 20V8L14 2ZM18 20H6V4H13V9H18V20Z" />
                    </svg>
                  </div>
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: "600",
                      color: "#1E293B",
                      maxWidth: "320px",
                      wordBreak: "break-all",
                    }}
                  >
                    {activeFileName}
                  </span>
                  <a
                    href={activeFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...styles.btnPrimary,
                      margin: 0,
                      textDecoration: "none",
                      padding: "8px 16px",
                      fontSize: "13px",
                      width: "auto",
                    }}
                  >
                    Abrir archivo
                  </a>
                </div>
              )
            ) : (
              <div style={{ color: "#94A3B8", fontWeight: "600" }}>SIN ARCHIVO DISPONIBLE</div>
            )}
          </div>

          {recFiles.length > 1 && (
            <div
              style={{
                display: "flex",
                gap: "8px",
                overflowX: "auto",
                padding: "4px 0 16px 0",
                marginBottom: "16px",
              }}
            >
              {recFiles.map((file, idx) => {
                const fName = resolveFileName(file.nombre, file.ruta, file.url, `archivo_${idx + 1}`);
                const fExt = fName.split(".").pop()?.toLowerCase() || "";
                const isSelected = idx === safeFileIndex;
                return (
                  <button
                    key={`${file.ruta || file.url || fName}_${idx}`}
                    type="button"
                    onClick={() => setSelectedDetailFileIndex(idx)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: isSelected ? "2px solid #004080" : "1px solid #CBD5E1",
                      backgroundColor: isSelected ? "#EFF6FF" : "#FFFFFF",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: isSelected ? "700" : "500",
                      color: isSelected ? "#004080" : "#475569",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "800",
                        padding: "2px 5px",
                        borderRadius: "4px",
                        backgroundColor: fExt === "pdf" ? "#FEE2E2" : "#E0F2FE",
                        color: fExt === "pdf" ? "#DC2626" : "#0284C7",
                      }}
                    >
                      {fExt.toUpperCase() || "IMG"}
                    </span>
                    <span
                      style={{
                        maxWidth: "140px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {fName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div
            style={{
              ...styles.card,
              padding: "20px",
              boxShadow: "none",
              border: "1px solid #E2E8F0",
              height: "auto",
              minHeight: "min-content",
              display: "flex",
              flexDirection: "column",
              flexShrink: 0,
            }}
          >
            <h4 style={{ ...styles.heading, fontSize: "14px", borderBottom: "1px solid #F1F5F9" }}>
              DATOS DEL REPORTE
            </h4>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={styles.label}>PROYECTO</label>
                <div style={styles.text}>{proyectoStr}</div>
              </div>

              <div>
                <label style={styles.label}>Enlace</label>
                {activeFile?.url ? (
                  <a
                    href={activeFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...styles.text,
                      color: "#0284C7",
                      wordBreak: "break-all",
                      textDecoration: "underline",
                    }}
                  >
                    {activeFile.url}
                  </a>
                ) : (
                  <div style={styles.text}>---</div>
                )}
              </div>

              <div>
                <label style={styles.label}>Dueño</label>
                <div style={styles.text}>{rec.correo || "---"}</div>
              </div>

              <div>
                <label style={styles.label}>FRENTE</label>
                <div style={styles.text}>{rec.nombre_frente || "---"}</div>
              </div>

              <div>
                <label style={styles.label}>LOCALIDAD</label>
                <div style={styles.text}>{rec.nombre_localidad || "---"}</div>
              </div>

              {rec.nombre_subestacion && (
                <div>
                  <label style={styles.label}>SUBESTACIÓN</label>
                  <div style={styles.text}>{rec.nombre_subestacion}</div>
                </div>
              )}

              <div>
                <label style={styles.label}>ÍTEM / SECCIÓN</label>
                <div style={styles.text}>{rec.nombre_item || "---"}</div>
              </div>

              <div>
                <label style={styles.label}>GRUPO</label>
                <div style={styles.text}>{rec.nombre_grupo || "---"}</div>
              </div>

              <div>
                <label style={styles.label}>ACTIVIDAD / DETALLE</label>
                <div style={styles.text}>{activityDetailLabel}</div>
              </div>

              {rec.ohms !== null && rec.ohms !== undefined && String(rec.ohms).trim() !== "" && (
                <div>
                  <label style={styles.label}>ESPECIFICACIÓN</label>
                  <div style={styles.text}>{String(rec.ohms)}</div>
                </div>
              )}

              <div>
                <label style={styles.label}>COORDENADAS</label>
                <div style={styles.monoText}>
                  {rec.latitud
                    ? `${rec.latitud.toFixed(6)}, ${rec.longitud?.toFixed(6)}`
                    : "NO REGISTRADAS"}
                </div>
              </div>

              <div>
                <label style={styles.label}>OBSERVACIONES</label>
                <div
                  style={{
                    ...styles.text,
                    backgroundColor: "#F8FAFC",
                    padding: "10px",
                    borderRadius: "4px",
                    border: "1px solid #F1F5F9",
                    color: rec.comentario ? "#334155" : "#94A3B8",
                    fontStyle: rec.comentario ? "normal" : "italic",
                  }}
                >
                  {rec.comentario || "Sin observaciones."}
                </div>
              </div>

              <div>
                <label style={styles.label}>Supervisor</label>
                <div style={styles.text}>{getVerificado(rec.supervisor)}</div>
                {isSupervisor && (
                  <button
                    onClick={() => handleToggleVerificacion(rec.id_registro, "Supervisor", rec.supervisor)}
                    style={{
                      ...styles.btnSecondary,
                      margin: 0,
                      height: "44px",
                      width: "100%",
                      backgroundColor: rec.supervisor === 1 ? "#EF4444" : "#3B82F6",
                      color: "#FFFFFF",
                      border: "none",
                    }}
                  >
                    {rec.supervisor === 1 ? "Anular Verificación" : "Verificar como Supervisor"}
                  </button>
                )}
              </div>

              <div>
                <label style={styles.label}>Especialista</label>
                <div style={styles.text}>{getVerificado(rec.especialista)}</div>
                {isEspecialista && (
                  <button
                    onClick={() => handleToggleVerificacion(rec.id_registro, "Especialista", rec.especialista)}
                    style={{
                      ...styles.btnSecondary,
                      margin: 0,
                      height: "44px",
                      width: "100%",
                      backgroundColor: rec.especialista === 1 ? "#EF4444" : "#3B82F6",
                      color: "#FFFFFF",
                      border: "none",
                    }}
                  >
                    {rec.especialista === 1 ? "Anular Verificación" : "Verificar como Especialista"}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "16px",
              marginTop: "24px",
              paddingBottom: "40px",
            }}
          >
            <button onClick={() => onDelete(rec)} style={{ ...styles.btnDanger, margin: 0, flex: 1, height: "48px" }}>
              ELIMINAR
            </button>
            <button onClick={onEdit} style={{ ...styles.btnSecondary, margin: 0, flex: 1, height: "48px" }}>
              EDITAR
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {selectedRecordId && renderDetail()}
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", paddingBottom: "24px" }}>
        <div
          style={
            isDesktop
              ? {
                  display: "grid",
                  gridTemplateColumns: "minmax(340px, 1.05fr) minmax(420px, 1fr)",
                  gap: "20px",
                  alignItems: "start",
                }
              : {
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }
          }
        >
          {/* Left column (Desktop) / Top section (Mobile): KPIs + Category Chart */}
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <RecordsKpiCards
              summary={summary}
              scopeLabel={scopeLabel}
              isLoading={isLoadingMetrics}
              onModeChange={setMetricMode}
              budgetWarning={metricMode === "budget" ? budgetError : null}
              onRetryBudget={reloadBudgetData}
            />

            {!isDesktop && (
              <button
                type="button"
                onClick={() => setIsChartExpandedMobile((prev) => !prev)}
                style={{
                  ...styles.btnSecondary,
                  margin: "0 0 12px 0",
                  height: "38px",
                  fontSize: "12px",
                }}
              >
                {isChartExpandedMobile
                  ? "Ocultar gráfico por grupo"
                  : "Mostrar gráfico por grupo"}
              </button>
            )}

            {(isDesktop || isChartExpandedMobile) && (
              <CategoryProgressChart
                groups={summary.groups}
                overallPercentage={summary.overallPercentage}
                totalScheduled={summary.totalScheduled}
                completedCount={summary.completedCount}
                selectedGroup={gallery.selectedGroup}
                onSelectGroup={gallery.setSelectedGroup}
                isLoading={isLoadingMetrics}
                mode={summary.mode}
              />
            )}
          </div>

          {/* Right column (Desktop) / Bottom section (Mobile): Drive Records Explorer */}
          <div
            style={{
              ...styles.card,
              maxHeight: "none",
              minHeight: "min-content",
              overflow: "visible",
              padding: "16px",
              marginBottom: 0,
              minWidth: 0,
            }}
          >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <h2 style={{ ...styles.heading, margin: 0, borderBottom: "none", paddingBottom: 0 }}>
              Explorador de Registros
            </h2>
            <span style={{ fontSize: "13px", color: "#64748B", fontWeight: "600" }}>
              Registros cargados: {records?.length || 0}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
              padding: "16px",
              backgroundColor: "#F8FAFC",
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
            }}
          >
            <FilterSelect
              label="Proyecto"
              value={gallery.selectedProjectId ? String(gallery.selectedProjectId) : ""}
              options={projectOptions}
              onChange={(value) => gallery.setSelectedProjectId(value ? Number(value) : null)}
              placeholder="Todos los proyectos"
            />
            <FilterSelect
              label="Sección"
              value={gallery.selectedItem || ""}
              options={itemOptions}
              onChange={(value) => gallery.setSelectedItem(value || null)}
              placeholder="Todas las secciones"
            />
            <FilterSelect
              label="Frente"
              value={gallery.selectedFrontId ? String(gallery.selectedFrontId) : ""}
              options={frontOptions}
              onChange={(value) => gallery.setSelectedFrontId(value ? Number(value) : null)}
              placeholder="Todos los frentes"
            />
            <FilterSelect
              label="Localidad"
              value={gallery.selectedLocalityId ? String(gallery.selectedLocalityId) : ""}
              options={localityOptions}
              onChange={(value) => gallery.setSelectedLocalityId(value ? Number(value) : null)}
              placeholder="Todas las localidades"
            />
            {substationOptions.length > 0 && (
              <FilterSelect
                label="Subestación"
                value={gallery.selectedSubstation || ""}
                options={substationOptions}
                onChange={(value) => gallery.setSelectedSubstation(value || null)}
                placeholder="Todas las subestaciones"
              />
            )}
            <FilterSelect
              label="Estructura"
              value={gallery.selectedStructure || ""}
              options={structureOptions}
              onChange={(value) => gallery.setSelectedStructure(value || null)}
              placeholder="Todas las estructuras"
            />
            <FilterSelect
              label="Grupo"
              value={gallery.selectedGroup || ""}
              options={groupOptions}
              onChange={(value) => gallery.setSelectedGroup(value || null)}
              placeholder="Todos los grupos"
            />
            <FilterSelect
              label="Actividad"
              value={gallery.selectedActivityId ? String(gallery.selectedActivityId) : ""}
              options={activityOptions}
              onChange={(value) => gallery.setSelectedActivityId(value ? Number(value) : null)}
              placeholder="Todas las actividades"
            />
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                onClick={gallery.clearFilters}
                style={{ ...styles.btnSecondary, margin: 0, width: "100%", height: "38px", fontSize: "12px" }}
              >
                Limpiar filtros
              </button>
            </div>
          </div>

          {gallery.selectedGroup && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                padding: "8px 12px",
                marginBottom: "12px",
                backgroundColor: "#EFF6FF",
                border: "1px solid #BFDBFE",
                borderRadius: "8px",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: "700", color: "#004080" }}>
                Grupo: {gallery.selectedGroup}
              </span>
              <button
                type="button"
                onClick={() => gallery.setSelectedGroup(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#004080",
                  fontSize: "14px",
                  fontWeight: "800",
                  cursor: "pointer",
                  padding: "0 4px",
                  lineHeight: 1,
                }}
                aria-label="Quitar filtro de grupo"
              >
                ×
              </button>
            </div>
          )}

          {breadcrumbParts.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                alignItems: "center",
                padding: "10px 14px",
                borderBottom: "1px solid #E2E8F0",
                marginBottom: "14px",
                backgroundColor: "#F8FAFC",
                borderRadius: "8px",
              }}
            >
              {breadcrumbParts.map((part, index) => (
                <React.Fragment key={`${part.name}_${index}`}>
                  <span
                    onClick={part.onClick}
                    style={{
                      fontSize: "13px",
                      fontWeight: part.onClick ? "700" : "600",
                      color: part.onClick ? "#004080" : "#475569",
                      cursor: part.onClick ? "pointer" : "default",
                    }}
                  >
                    {part.name}
                  </span>
                  {index < breadcrumbParts.length - 1 && (
                    <span style={{ color: "#94A3B8", fontWeight: "600" }}>/</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column" }}>
            {isLoading ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#64748B" }}>
                Cargando explorador...
              </div>
            ) : currentFolderLevel ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div
                  style={{
                    fontSize: "12px",
                    color: "#64748B",
                    fontWeight: "700",
                    letterSpacing: "0.5px",
                    textTransform: "uppercase",
                    marginBottom: "4px",
                  }}
                >
                  {currentFolderLevel.level} ({currentFolderLevel.items.length})
                </div>

                {currentFolderLevel.items.length === 0 ? (
                  <div style={{ padding: "40px", textAlign: "center", color: "#64748B", fontStyle: "italic" }}>
                    Carpeta vacía.
                  </div>
                ) : (
                  currentFolderLevel.items.map((item) => (
                    <div
                      key={item.value}
                      role="button"
                      tabIndex={0}
                      onClick={() => currentFolderLevel.onSelect(item.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          currentFolderLevel.onSelect(item.value);
                        }
                      }}
                      style={{
                        ...styles.listItem,
                        padding: "12px 16px",
                        borderRadius: "8px",
                        marginBottom: "4px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="#64748B" xmlns="http://www.w3.org/2000/svg">
                          <path d="M10 4H4C2.9 4 2.01 4.9 2.01 6L2 18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6H12L10 4Z" />
                        </svg>
                        <span style={{ fontWeight: "600", color: "#334155", fontSize: "14px" }}>
                          {item.label}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontSize: "12px", color: "#64748B", fontWeight: "700", letterSpacing: "0.5px" }}>
                    {filteredFiles.length} ARCHIVOS ({filteredRecords.length} REGISTROS)
                  </span>

                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      backgroundColor: "#F1F5F9",
                      borderRadius: "8px",
                      padding: "3px",
                      border: "1px solid #CBD5E1",
                      gap: "2px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleViewModeChange("list")}
                      title="Vista Lista (Drive)"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: viewMode === "list" ? "#FFFFFF" : "transparent",
                        color: viewMode === "list" ? "#004080" : "#64748B",
                        boxShadow: viewMode === "list" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: viewMode === "list" ? "700" : "500",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="8" y1="6" x2="21" y2="6" />
                        <line x1="8" y1="12" x2="21" y2="12" />
                        <line x1="8" y1="18" x2="21" y2="18" />
                        <line x1="3" y1="6" x2="3.01" y2="6" />
                        <line x1="3" y1="12" x2="3.01" y2="12" />
                        <line x1="3" y1="18" x2="3.01" y2="18" />
                      </svg>
                      <span>Lista</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleViewModeChange("grid")}
                      title="Vista Previsualización (Cuadrícula)"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: viewMode === "grid" ? "#FFFFFF" : "transparent",
                        color: viewMode === "grid" ? "#004080" : "#64748B",
                        boxShadow: viewMode === "grid" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: viewMode === "grid" ? "700" : "500",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                      </svg>
                      <span>Previsualización</span>
                    </button>
                  </div>
                </div>

                {filteredFiles.length === 0 ? (
                  <div style={{ padding: "40px", textAlign: "center", color: "#64748B", fontStyle: "italic" }}>
                    No se han encontrado archivos.
                  </div>
                ) : viewMode === "grid" ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
                      gap: "14px",
                      marginBottom: "12px",
                    }}
                  >
                    {paginatedFiles.map((fileItem) => {
                      const primaryLabel = getPrimaryRecordLabel(fileItem.record);
                      const isPdf = fileItem.extension === "pdf";
                      const isImage = isImageExtension(fileItem.extension) || (!fileItem.extension && Boolean(fileItem.fileUrl));
                      const totalFiles = fileItem.record.total_imagenes || 1;

                      return (
                        <div
                          key={fileItem.id}
                          onClick={() => openRecordAtFile(fileItem.record.id_registro, fileItem.fileIndex)}
                          style={{
                            backgroundColor: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: "12px",
                            overflow: "hidden",
                            display: "flex",
                            flexDirection: "column",
                            cursor: "pointer",
                            transition: "all 0.18s ease",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                            position: "relative",
                          }}
                        >
                          {isImage && fileItem.fileUrl ? (
                            <div
                              style={{
                                width: "100%",
                                height: "140px",
                                backgroundColor: "#F1F5F9",
                                position: "relative",
                                overflow: "hidden",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <img
                                src={fileItem.fileUrl}
                                alt={fileItem.fileName}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "140px",
                                  objectFit: "cover",
                                  display: "block",
                                }}
                              />
                              {totalFiles > 1 && (
                                <span
                                  style={{
                                    position: "absolute",
                                    top: "6px",
                                    right: "6px",
                                    backgroundColor: "rgba(15, 23, 42, 0.8)",
                                    color: "#FFFFFF",
                                    fontSize: "10px",
                                    fontWeight: "700",
                                    padding: "2px 6px",
                                    borderRadius: "999px",
                                  }}
                                >
                                  {fileItem.fileIndex + 1}/{totalFiles}
                                </span>
                              )}
                              <span
                                style={{
                                  position: "absolute",
                                  bottom: "6px",
                                  right: "6px",
                                  backgroundColor: "rgba(15, 23, 42, 0.75)",
                                  color: "#FFFFFF",
                                  fontSize: "10px",
                                  fontWeight: "700",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  textTransform: "uppercase",
                                }}
                              >
                                {fileItem.extension || "IMG"}
                              </span>
                            </div>
                          ) : isPdf ? (
                            <div
                              style={{
                                width: "100%",
                                height: "140px",
                                backgroundColor: "#FEF2F2",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "8px",
                                borderBottom: "1px solid #FEE2E2",
                              }}
                            >
                              <div
                                style={{
                                  width: "46px",
                                  height: "46px",
                                  borderRadius: "10px",
                                  backgroundColor: "#DC2626",
                                  color: "#FFFFFF",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "14px",
                                  fontWeight: "800",
                                }}
                              >
                                PDF
                              </div>
                              <span style={{ fontSize: "11px", color: "#991B1B", fontWeight: "700" }}>
                                Documento PDF
                              </span>
                            </div>
                          ) : (
                            <div
                              style={{
                                width: "100%",
                                height: "140px",
                                backgroundColor: "#F8FAFC",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "6px",
                                borderBottom: "1px solid #E2E8F0",
                              }}
                            >
                              <svg width="42" height="42" viewBox="0 0 24 24" fill="#94A3B8">
                                <path d="M14 2H6C4.9 2 4.01 2.9 4.01 4L4 20C4 21.1 4.89 22 5.99 22H18C19.1 22 20 21.1 20 20V8L14 2ZM18 20H6V4H13V9H18V20Z" />
                              </svg>
                              <span
                                style={{
                                  fontSize: "11px",
                                  color: "#64748B",
                                  fontWeight: "700",
                                  textTransform: "uppercase",
                                }}
                              >
                                {fileItem.extension || "ARCHIVO"}
                              </span>
                            </div>
                          )}

                          <div
                            style={{
                              padding: "10px 12px",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              flex: 1,
                            }}
                          >
                            <div style={{ minWidth: 0, marginBottom: "8px" }}>
                              <div
                                style={{
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  color: "#1E293B",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  lineHeight: "1.3",
                                }}
                                title={primaryLabel}
                              >
                                {primaryLabel}
                              </div>
                              <div
                                style={{
                                  fontSize: "11px",
                                  color: "#64748B",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  marginTop: "2px",
                                }}
                                title={fileItem.fileName}
                              >
                                {fileItem.fileName}
                              </div>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                paddingTop: "6px",
                                borderTop: "1px solid #F1F5F9",
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span style={{ fontSize: "10px", color: "#94A3B8", fontWeight: "600" }}>
                                #{fileItem.record.id_registro}
                              </span>

                              {fileItem.fileUrl && (
                                <button
                                  type="button"
                                  title="Abrir en nueva pestaña"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(fileItem.fileUrl, "_blank", "noopener,noreferrer");
                                  }}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    padding: "4px 6px",
                                    cursor: "pointer",
                                    color: "#64748B",
                                    borderRadius: "4px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <polyline points="15 3 21 3 21 9" />
                                    <line x1="10" y1="14" x2="21" y2="3" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {paginatedFiles.map((fileItem) => {
                      const primaryLabel = getPrimaryRecordLabel(fileItem.record);
                      const isPdf = fileItem.extension === "pdf";
                      const isImage = isImageExtension(fileItem.extension) || (!fileItem.extension && Boolean(fileItem.fileUrl));

                      return (
                        <div
                          key={fileItem.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openRecordAtFile(fileItem.record.id_registro, fileItem.fileIndex)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openRecordAtFile(fileItem.record.id_registro, fileItem.fileIndex);
                            }
                          }}
                          style={{
                            ...styles.listItem,
                            padding: "10px 14px",
                            borderRadius: "8px",
                            marginBottom: 0,
                            cursor: "pointer",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                            {isPdf ? (
                              <div
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  borderRadius: "6px",
                                  backgroundColor: "#FEE2E2",
                                  color: "#DC2626",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "11px",
                                  fontWeight: "800",
                                  flexShrink: 0,
                                  border: "1px solid #FECACA",
                                }}
                              >
                                PDF
                              </div>
                            ) : isImage ? (
                              <div
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  borderRadius: "6px",
                                  backgroundColor: "#E0F2FE",
                                  color: "#0284C7",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                  border: "1px solid #BAE6FD",
                                }}
                              >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                  <circle cx="8.5" cy="8.5" r="1.5" />
                                  <polyline points="21 15 16 10 5 21" />
                                </svg>
                              </div>
                            ) : (
                              <div
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  borderRadius: "6px",
                                  backgroundColor: "#F1F5F9",
                                  color: "#64748B",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                  border: "1px solid #CBD5E1",
                                }}
                              >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M14 2H6C4.9 2 4.01 2.9 4.01 4L4 20C4 21.1 4.89 22 5.99 22H18C19.1 22 20 21.1 20 20V8L14 2ZM18 20H6V4H13V9H18V20Z" />
                                </svg>
                              </div>
                            )}

                            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                              <span
                                style={{
                                  fontWeight: "600",
                                  color: "#334155",
                                  fontSize: "14px",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {primaryLabel}
                              </span>
                              <span
                                style={{
                                  fontSize: "12px",
                                  color: "#64748B",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {fileItem.fileName}
                                {fileItem.record.nombre_actividad ? ` · ${fileItem.record.nombre_actividad}` : ""}
                              </span>
                            </div>
                          </div>

                          <div
                            style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>
                              #{fileItem.record.id_registro}
                            </span>
                            {fileItem.fileUrl && (
                              <button
                                type="button"
                                title="Abrir en nueva pestaña"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.open(fileItem.fileUrl, "_blank", "noopener,noreferrer");
                                }}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: "6px",
                                  cursor: "pointer",
                                  color: "#64748B",
                                  borderRadius: "6px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                  <polyline points="15 3 21 3 21 9" />
                                  <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {filteredFiles.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "24px",
                      paddingTop: "16px",
                      borderTop: "1px solid #E2E8F0",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <label style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>Mostrar:</label>
                      <select
                        value={itemsPerPage}
                        onChange={(e) => setItemsPerPage(Number(e.target.value))}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          border: "1px solid #CBD5E1",
                          fontSize: "12px",
                          color: "#334155",
                          backgroundColor: "#FFFFFF",
                          cursor: "pointer",
                        }}
                      >
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value={filteredFiles.length}>Todos</option>
                      </select>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                      <span style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>
                        Página {validCurrentPage} de {totalPages}
                      </span>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={validCurrentPage === 1}
                          style={{ ...styles.btnSecondary, margin: 0, width: "100%", height: "38px", fontSize: "12px" }}
                        >
                          Anterior
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={validCurrentPage === totalPages}
                          style={{ ...styles.btnSecondary, margin: 0, width: "100%", height: "38px", fontSize: "12px" }}
                        >
                          Siguiente
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};
