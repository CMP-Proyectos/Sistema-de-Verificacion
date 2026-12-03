import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchGlobalMapRecords,
  getUserMapRecords,
  isNetworkUnavailableError,
  MapRecord,
  ProjectRecord,
} from "../../services/dataService";
import type { UserRecord } from "../../types/records.types";
import { SUPABASE_URL } from "../../services/supabaseClient";
import { useRecordFilters } from "./useRecordFilters";

export type MapMode = "mine" | "global";

type ToastType = "success" | "error" | "info";

type UseMapFlowParams = {
  isActive: boolean;
  isOnline: boolean;
  sessionUserId?: string;
  projects: ProjectRecord[];
  userRecords: UserRecord[];
  isLoadingUserRecords: boolean;
  loadUserRecords: () => Promise<void>;
  showToast: (msg: string, type: ToastType) => void;
};

export type UseMapFlowResult = {
  mode: MapMode;
  setMode: (mode: MapMode) => void;
  selectedProjectId: number | null;
  selectedItem: string | null;
  selectedFrontId: number | null;
  selectedLocalityId: number | null;
  selectedSubstation: string | null;
  selectedStructure: string | null;
  selectedGroup: string | null;
  selectedActivityId: number | null;
  projects: ProjectRecord[];
  items: string[];
  fronts: { id: number | null; name: string }[];
  localities: { id: number | null; name: string }[];
  substations: string[];
  structures: string[];
  groups: string[];
  activities: { id: number | null; name: string }[];
  selectedProjectName: string | null;
  selectedFrontName: string | null;
  selectedLocalityName: string | null;
  selectedActivityName: string | null;
  shouldShowSubstationFilter: boolean;
  isLoadingRecords: boolean;
  globalError: string | null;
  filteredRecords: MapRecord[];
  selectedRecord: MapRecord | null;
  selectedRecordId: number | null;
  setSelectedRecordId: (id: number | null) => void;
  setSelectedProjectId: (projectId: number | null) => void;
  setSelectedItem: (item: string | null) => void;
  setSelectedFrontId: (frontId: number | null) => void;
  setSelectedLocalityId: (localityId: number | null) => void;
  setSelectedSubstation: (substation: string | null) => void;
  setSelectedStructure: (structure: string | null) => void;
  setSelectedGroup: (group: string | null) => void;
  setSelectedActivityId: (activityId: number | null) => void;
  clearFilters: () => void;
  refreshGlobalRecords: () => Promise<void>;
  is3DMode: boolean;
  is3DAvailable: boolean | null;
  isChecking3D: boolean;
  toggle3DMode: () => void;
  exit3DMode: () => void;
  terrainTilesUrl: string | null;
  terrainBounds: [number, number, number, number] | null;
};

const BUCKET_NAME = "Archivos RGB";
const TERRAIN_TILES_BASE_URL = `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(BUCKET_NAME)}`;

export function useMapFlow({
  isActive,
  isOnline,
  sessionUserId,
  projects,
  userRecords,
  isLoadingUserRecords,
  loadUserRecords,
  showToast,
}: UseMapFlowParams): UseMapFlowResult {
  const [mode, setMode] = useState<MapMode>("mine");
  const [globalRecordsByProject, setGlobalRecordsByProject] = useState<Record<number, MapRecord[]>>({});
  const [isLoadingGlobalRecords, setIsLoadingGlobalRecords] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [hasRequestedMineRecords, setHasRequestedMineRecords] = useState(false);

  const [is3DMode, setIs3DMode] = useState(false);
  const [is3DAvailable, setIs3DAvailable] = useState<boolean | null>(null);
  const [isChecking3D, setIsChecking3D] = useState(false);
  const [terrainBounds, setTerrainBounds] = useState<[number, number, number, number] | null>(null);

  const scopedUserRecords = useMemo(
    () =>
      userRecords.filter(
        (record) => !sessionUserId || !record.user_id || record.user_id === sessionUserId
      ),
    [sessionUserId, userRecords]
  );

  const personalMapRecords = useMemo(() => getUserMapRecords(scopedUserRecords), [scopedUserRecords]);

  // Necesitamos el selectedProjectId para resolver los registros globales del proyecto activo
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);

  const cachedGlobalRecords = useMemo(
    () => (activeProjectId ? globalRecordsByProject[activeProjectId] || [] : []),
    [globalRecordsByProject, activeProjectId]
  );

  const baseRecords = useMemo(() => {
    return mode === "mine" ? personalMapRecords : (activeProjectId ? cachedGlobalRecords : []);
  }, [mode, personalMapRecords, activeProjectId, cachedGlobalRecords]);

  const filterState = useRecordFilters<MapRecord>(baseRecords, projects);

  useEffect(() => {
    setActiveProjectId(filterState.selectedProjectId);
  }, [filterState.selectedProjectId]);

  const clearFilters = useCallback(() => {
    filterState.clearFilters();
    setIs3DMode(false);
    setIs3DAvailable(null);
    setTerrainBounds(null);
  }, [filterState]);

  const selectedRecord = useMemo(
    () => filterState.filteredRecords.find((record) => record.id_registro === filterState.selectedRecordId) || null,
    [filterState.filteredRecords, filterState.selectedRecordId]
  );

  const refreshGlobalRecords = useCallback(async () => {
    const projectId = filterState.selectedProjectId;
    if (!projectId) return;
    if (!isOnline) {
      setGlobalError("Sin conexion para consultar el mapa global.");
      return;
    }

    setIsLoadingGlobalRecords(true);
    setGlobalError(null);

    try {
      const records = await fetchGlobalMapRecords(projectId);
      setGlobalRecordsByProject((current) => ({
        ...current,
        [projectId]: records,
      }));
    } catch (error: any) {
      console.error("[MAP] Error cargando mapa global", error);
      const message =
        error?.message?.includes("get_mapa_global") || error?.message?.includes("RPC")
          ? "No se pudo consultar la RPC get_mapa_global para este proyecto."
          : isNetworkUnavailableError(error)
            ? "Sin conexion para consultar el mapa global."
            : "No se pudo cargar el mapa global.";

      setGlobalError(message);
      showToast(message, "info");
    } finally {
      setIsLoadingGlobalRecords(false);
    }
  }, [filterState.selectedProjectId, isOnline, showToast]);

  useEffect(() => {
    setHasRequestedMineRecords(false);
  }, [sessionUserId]);

  useEffect(() => {
    const projectId = filterState.selectedProjectId;
    if (!projectId || globalRecordsByProject[projectId] || !isActive || mode !== "global") return;
    if (!isOnline) {
      setGlobalError("Sin conexion para consultar el mapa global.");
      return;
    }
    void refreshGlobalRecords();
  }, [filterState.selectedProjectId, globalRecordsByProject, isActive, isOnline, mode, refreshGlobalRecords]);

  useEffect(() => {
    if (!isActive || mode !== "mine" || !sessionUserId || hasRequestedMineRecords || isLoadingUserRecords) return;
    if (!isOnline) return;
    if (userRecords.length > 0) {
      setHasRequestedMineRecords(true);
      return;
    }
    setHasRequestedMineRecords(true);
    void loadUserRecords();
  }, [
    hasRequestedMineRecords,
    isActive,
    isLoadingUserRecords,
    isOnline,
    loadUserRecords,
    mode,
    sessionUserId,
    userRecords.length,
  ]);

  useEffect(() => {
    if (!filterState.selectedProjectId) setGlobalError(null);
  }, [filterState.selectedProjectId]);

  useEffect(() => {
    if (!filterState.selectedRecordId) return;
    if (!filterState.filteredRecords.some((record) => record.id_registro === filterState.selectedRecordId)) {
      filterState.setSelectedRecordId(null);
    }
  }, [filterState]);

  useEffect(() => {
    if (
      filterState.selectedProjectId &&
      !projects.some((project) => project.ID_Proyectos === filterState.selectedProjectId)
    ) {
      clearFilters();
    }
  }, [clearFilters, projects, filterState.selectedProjectId]);

  const check3DAvailability = useCallback(async (localityId: number, records: MapRecord[]) => {
    setIsChecking3D(true);
    setIs3DAvailable(null);
    setTerrainBounds(null);
    const locStr = String(localityId);

    try {
      const metadataUrl = `${TERRAIN_TILES_BASE_URL}/${locStr}/metadata.json`;
      const res = await fetch(metadataUrl);

      if (!res.ok) {
        console.warn(`[MAP 3D] metadata.json no encontrado para localidad ${locStr} (HTTP ${res.status})`);
        setIs3DAvailable(false);
        return;
      }

      const metadata = await res.json();
      console.info("[MAP 3D] Terreno encontrado, metadata:", metadata);

      if (metadata.bounds) {
        const parts = String(metadata.bounds).split(",").map(Number);
        if (parts.length === 4 && parts.every(Number.isFinite)) {
          setTerrainBounds(parts as [number, number, number, number]);
        }
      }

      if (!metadata.bounds && records.length > 0) {
        const lats = records.map((r) => r.latitud);
        const lngs = records.map((r) => r.longitud);
        const pad = 0.05;
        const estimatedBounds: [number, number, number, number] = [
          Math.min(...lngs) - pad,
          Math.min(...lats) - pad,
          Math.max(...lngs) + pad,
          Math.max(...lats) + pad,
        ];
        setTerrainBounds(estimatedBounds);
        console.info("[MAP 3D] Bounds estimados desde registros filtrados:", estimatedBounds);
      }

      setIs3DAvailable(true);
    } catch (err) {
      console.warn("[MAP 3D] Error verificando carpeta de terreno 3D:", err);
      setIs3DAvailable(false);
    } finally {
      setIsChecking3D(false);
    }
  }, []);

  const filteredRecordsRef = useRef(filterState.filteredRecords);
  filteredRecordsRef.current = filterState.filteredRecords;

  useEffect(() => {
    setIs3DMode(false);
    setIs3DAvailable(null);
    setTerrainBounds(null);
    if (!filterState.selectedLocalityId) return;
    void check3DAvailability(filterState.selectedLocalityId, filteredRecordsRef.current);
  }, [filterState.selectedLocalityId, check3DAvailability]);

  const toggle3DMode = useCallback(() => {
    if (is3DMode) {
      setIs3DMode(false);
      return;
    }
    if (is3DAvailable) {
      setIs3DMode(true);
    } else {
      showToast("No hay datos de terreno 3D disponibles para esta localidad.", "info");
    }
  }, [is3DMode, is3DAvailable, showToast]);

  const exit3DMode = useCallback(() => setIs3DMode(false), []);

  const terrainTilesUrl = useMemo(() => {
    if (!filterState.selectedLocalityId || !is3DAvailable) return null;
    return `${TERRAIN_TILES_BASE_URL}/${filterState.selectedLocalityId}/{z}/{x}/{y}.png`;
  }, [filterState.selectedLocalityId, is3DAvailable]);

  const shouldShowSubstationFilter = Boolean(filterState.selectedLocalityId) && filterState.substations.length > 0;

  return {
    mode,
    setMode,
    selectedProjectId: filterState.selectedProjectId,
    selectedItem: filterState.selectedItem,
    selectedFrontId: filterState.selectedFrontId,
    selectedLocalityId: filterState.selectedLocalityId,
    selectedSubstation: filterState.selectedSubstation,
    selectedStructure: filterState.selectedStructure,
    selectedGroup: filterState.selectedGroup,
    selectedActivityId: filterState.selectedActivityId,
    projects,
    items: filterState.items,
    fronts: filterState.fronts,
    localities: filterState.localities,
    substations: filterState.substations,
    structures: filterState.structures,
    groups: filterState.groups,
    activities: filterState.activities,
    selectedProjectName: filterState.selectedProjectName,
    selectedFrontName: filterState.selectedFrontName,
    selectedLocalityName: filterState.selectedLocalityName,
    selectedActivityName: filterState.selectedActivityName,
    shouldShowSubstationFilter,
    isLoadingRecords: mode === "global" ? isLoadingGlobalRecords : isLoadingUserRecords,
    globalError,
    filteredRecords: filterState.filteredRecords,
    selectedRecord,
    selectedRecordId: filterState.selectedRecordId,
    setSelectedRecordId: filterState.setSelectedRecordId,
    setSelectedProjectId: filterState.setSelectedProjectId,
    setSelectedItem: filterState.setSelectedItem,
    setSelectedFrontId: filterState.setSelectedFrontId,
    setSelectedLocalityId: filterState.setSelectedLocalityId,
    setSelectedSubstation: filterState.setSelectedSubstation,
    setSelectedStructure: filterState.setSelectedStructure,
    setSelectedGroup: filterState.setSelectedGroup,
    setSelectedActivityId: filterState.setSelectedActivityId,
    clearFilters,
    refreshGlobalRecords,
    is3DMode,
    is3DAvailable,
    isChecking3D,
    toggle3DMode,
    exit3DMode,
    terrainTilesUrl,
    terrainBounds,
  };
}
