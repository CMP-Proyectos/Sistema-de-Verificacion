import type {
  ActivityRecord,
  DetailRecord,
  FrontRecord,
  LocalityRecord,
} from "../services/dataService";
import type { UserRecord } from "../types/records.types";
import { normalizeText, sortByLabel } from "./text";

export type AnalyticsMetricMode = "activities" | "budget";

export type GroupProgressMetric = {
  group: string;
  completed: number;
  total: number;
  pending: number;
  percentage: number;
  color: string;
};

export type RecordsDashboardSummary = {
  mode: AnalyticsMetricMode;
  unitLabel: string;
  totalScheduled: number;
  completedCount: number;
  pendingCount: number;
  overallPercentage: number;
  verifiedSupervisorCount: number;
  verifiedSpecialistCount: number;
  verifiedEitherCount: number;
  totalRecordsCount: number;
  groups: GroupProgressMetric[];
};

export type RecordsAnalyticsScope = {
  selectedProjectId: number | null;
  selectedItem: string | null;
  selectedFrontId: number | null;
  selectedLocalityId: number | null;
  selectedSubstation: string | null;
  selectedStructure: string | null;
  selectedGroup: string | null;
  selectedActivityId: number | null;
};

export type CatalogAnalyticsData = {
  fronts: FrontRecord[];
  localities: LocalityRecord[];
  details: DetailRecord[];
  activities: ActivityRecord[];
};

const GROUP_COLOR_PALETTE = [
  "#003366",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#14B8A6",
  "#6366F1",
];

const FALLBACK_GROUP = "Sin grupo";

export const resolveActivityGroup = (group?: string | null): string => {
  const trimmed = group?.trim();
  return trimmed ? trimmed : FALLBACK_GROUP;
};

export const formatMetricValue = (
  value: number,
  mode: AnalyticsMetricMode = "activities"
): string => {
  if (mode === "budget") {
    return `S/ ${value.toLocaleString("es-PE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return Math.round(value).toLocaleString("es-PE");
};

const matchesScope = (
  candidate: {
    projectId: number | null | undefined;
    item: string | null | undefined;
    frontId: number | null | undefined;
    localityId: number | null | undefined;
    substation: string | null | undefined;
    structure: string | null | undefined;
    group: string | null | undefined;
    activityId: number | null | undefined;
  },
  scope: RecordsAnalyticsScope,
  options: { ignoreGroup?: boolean } = {}
): boolean => {
  if (scope.selectedProjectId && candidate.projectId !== scope.selectedProjectId) return false;
  if (scope.selectedItem && normalizeText(candidate.item) !== normalizeText(scope.selectedItem)) return false;
  if (scope.selectedFrontId && candidate.frontId !== scope.selectedFrontId) return false;
  if (scope.selectedLocalityId && candidate.localityId !== scope.selectedLocalityId) return false;
  if (
    scope.selectedSubstation &&
    normalizeText(candidate.substation) !== normalizeText(scope.selectedSubstation)
  ) {
    return false;
  }
  if (
    scope.selectedStructure &&
    normalizeText(candidate.structure) !== normalizeText(scope.selectedStructure)
  ) {
    return false;
  }
  if (
    !options.ignoreGroup &&
    scope.selectedGroup &&
    normalizeText(candidate.group) !== normalizeText(scope.selectedGroup)
  ) {
    return false;
  }
  if (scope.selectedActivityId && candidate.activityId !== scope.selectedActivityId) return false;
  return true;
};

export const computeRecordsAnalytics = (
  catalog: CatalogAnalyticsData,
  records: UserRecord[],
  scope: RecordsAnalyticsScope
): RecordsDashboardSummary => {
  const frontById = new Map(catalog.fronts.map((front) => [front.ID_Frente, front]));
  const localityById = new Map(catalog.localities.map((locality) => [locality.ID_Localidad, locality]));
  const activityById = new Map(catalog.activities.map((activity) => [activity.ID_Actividad, activity]));

  // Assign deterministic colors based on all distinct groups in catalog
  const allGroups = Array.from(
    new Set(catalog.activities.map((activity) => resolveActivityGroup(activity.Grupo)))
  ).sort(sortByLabel);
  const colorByGroup = new Map<string, string>();
  allGroups.forEach((grp, idx) => {
    colorByGroup.set(grp, GROUP_COLOR_PALETTE[idx % GROUP_COLOR_PALETTE.length]);
  });

  const completedDetailIds = new Set<number>();
  for (const rec of records) {
    if (typeof rec.id_detalle === "number") {
      completedDetailIds.add(rec.id_detalle);
    }
  }

  let totalRecordsCount = 0;
  let verifiedSupervisorCount = 0;
  let verifiedSpecialistCount = 0;
  let verifiedEitherCount = 0;

  for (const rec of records) {
    const inScope = matchesScope(
      {
        projectId: rec.id_proyecto,
        item: rec.nombre_item,
        frontId: rec.id_frente,
        localityId: rec.id_localidad,
        substation: rec.nombre_subestacion,
        structure: rec.nombre_detalle,
        group: rec.nombre_grupo,
        activityId: rec.id_actividad,
      },
      scope
    );
    if (!inScope) continue;

    totalRecordsCount += 1;
    const isSup = rec.supervisor === 1;
    const isEsp = rec.especialista === 1;
    if (isSup) verifiedSupervisorCount += 1;
    if (isEsp) verifiedSpecialistCount += 1;
    if (isSup || isEsp) verifiedEitherCount += 1;
  }

  const chartBucketByGroup = new Map<
    string,
    { totalIds: Set<number>; completedIds: Set<number> }
  >();
  const overallTotalIds = new Set<number>();
  const overallCompletedIds = new Set<number>();

  for (const detail of catalog.details) {
    const locality = localityById.get(detail.ID_Localidad);
    const front = locality ? frontById.get(locality.ID_Frente) : undefined;
    const activity = activityById.get(detail.ID_Actividad);

    const candidate = {
      projectId: front?.ID_Proyecto,
      item: activity?.Item,
      frontId: locality?.ID_Frente,
      localityId: detail.ID_Localidad,
      substation: detail.Subestacion,
      structure: detail.Nombre_Detalle,
      group: activity?.Grupo,
      activityId: detail.ID_Actividad,
    };

    // Chart slices ignore selectedGroup so sibling slices remain visible (dimmed) when one is selected
    if (matchesScope(candidate, scope, { ignoreGroup: true })) {
      const groupName = resolveActivityGroup(activity?.Grupo);
      let entry = chartBucketByGroup.get(groupName);
      if (!entry) {
        entry = { totalIds: new Set<number>(), completedIds: new Set<number>() };
        chartBucketByGroup.set(groupName, entry);
      }

      entry.totalIds.add(detail.ID_DetallesActividad);
      if (completedDetailIds.has(detail.ID_DetallesActividad)) {
        entry.completedIds.add(detail.ID_DetallesActividad);
      }
    }

    // Overall KPI totals honor the full scope (including selectedGroup)
    if (matchesScope(candidate, scope)) {
      overallTotalIds.add(detail.ID_DetallesActividad);
      if (completedDetailIds.has(detail.ID_DetallesActividad)) {
        overallCompletedIds.add(detail.ID_DetallesActividad);
      }
    }
  }

  const sortedGroupNames = Array.from(chartBucketByGroup.keys()).sort(sortByLabel);
  const groups: GroupProgressMetric[] = sortedGroupNames.map((groupName, idx) => {
    const entry = chartBucketByGroup.get(groupName)!;
    const total = entry.totalIds.size;
    const completed = Math.min(total, entry.completedIds.size);
    const pending = Math.max(0, total - completed);
    const percentage = total > 0 ? Math.min(100, (completed / total) * 100) : 0;
    const color =
      colorByGroup.get(groupName) ??
      GROUP_COLOR_PALETTE[idx % GROUP_COLOR_PALETTE.length];

    return {
      group: groupName,
      completed,
      total,
      pending,
      percentage,
      color,
    };
  });

  const totalScheduled = overallTotalIds.size;
  const completedCount = Math.min(totalScheduled, overallCompletedIds.size);
  const pendingCount = Math.max(0, totalScheduled - completedCount);
  const overallPercentage =
    totalScheduled > 0 ? Math.min(100, (completedCount / totalScheduled) * 100) : 0;

  return {
    mode: "activities",
    unitLabel: "actividades",
    totalScheduled,
    completedCount,
    pendingCount,
    overallPercentage,
    verifiedSupervisorCount,
    verifiedSpecialistCount,
    verifiedEitherCount,
    totalRecordsCount,
    groups,
  };
};
