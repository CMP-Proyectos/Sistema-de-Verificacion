import type {
  ActivityRecord,
  BudgetDetailRecord,
  DetailRecord,
  FrontRecord,
  LocalityRecord,
} from "../services/dataService";
import type { UserRecord } from "../types/records.types";
import { normalizeText, sortByLabel } from "./text";

export type AnalyticsMetricMode = "activities" | "budget";
export type AnalyticsApprovalFilter = "all" | "supervisor" | "specialist" | "either" | "both";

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

export type RecordsAnalyticsOptions = {
  mode?: AnalyticsMetricMode;
  budgetDetails?: BudgetDetailRecord[] | null;
  approvalFilter?: AnalyticsApprovalFilter;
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

export const formatCompactMetricValue = (
  value: number,
  mode: AnalyticsMetricMode = "activities"
): string => {
  if (mode === "budget") {
    const abs = Math.abs(value);
    if (abs >= 1_000_000) {
      return `S/ ${(value / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
      return `S/ ${(value / 1_000).toFixed(1)}k`;
    }
    return `S/ ${Math.round(value).toLocaleString("es-PE")}`;
  }
  return Math.round(value).toLocaleString("es-PE");
};

const matchesApprovalFilter = (
  record: UserRecord,
  approvalFilter: AnalyticsApprovalFilter
): boolean => {
  switch (approvalFilter) {
    case "supervisor":
      return record.supervisor === 1;
    case "specialist":
      return record.especialista === 1;
    case "either":
      return record.supervisor === 1 || record.especialista === 1;
    case "both":
      return record.supervisor === 1 && record.especialista === 1;
    case "all":
    default:
      return true;
  }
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

const computeDetailProgress = (
  recordCount: number,
  mode: AnalyticsMetricMode,
  budget: BudgetDetailRecord | undefined,
  hasBudgetCatalog: boolean
): { scheduled: number; completed: number } => {
  if (mode === "budget") {
    if (!budget || budget.cantidad <= 0) {
      return { scheduled: 0, completed: 0 };
    }

    const scheduled =
      Number.isFinite(budget.monto_programado) && budget.monto_programado >= 0
        ? budget.monto_programado
        : budget.cantidad * Math.max(0, budget.costo_unitario || 0);

    if (scheduled <= 0) {
      return { scheduled: 0, completed: 0 };
    }

    const executedRatio =
      budget.tipo_medicion === "completitud"
        ? recordCount >= 1
          ? 1
          : 0
        : Math.min(1, Math.max(0, recordCount) / budget.cantidad);

    const completed = Math.min(scheduled, scheduled * executedRatio);
    return { scheduled, completed };
  }

  // Modo físico ("activities"):
  // - Cuando existen cantidades oficiales cargadas desde la vista, las actividades de tipo "conteo"
  //   usan la cantidad programada real (topeada al 100%), las de "completitud" (km/m3) cuentan como
  //   1 tramo/estructura activa, y las filas con cantidad = 0 no inflan el denominador.
  // - Sin datos de la vista (offline / tests legados), cada detalle equivale a 1 actividad.
  if (!hasBudgetCatalog) {
    return {
      scheduled: 1,
      completed: recordCount >= 1 ? 1 : 0,
    };
  }

  if (!budget || budget.cantidad <= 0) {
    return { scheduled: 0, completed: 0 };
  }

  if (budget.tipo_medicion === "completitud") {
    return {
      scheduled: 1,
      completed: recordCount >= 1 ? 1 : 0,
    };
  }

  const scheduledUnits = budget.cantidad;
  const completedUnits = Math.min(scheduledUnits, Math.max(0, recordCount));
  return {
    scheduled: scheduledUnits,
    completed: completedUnits,
  };
};

export const computeRecordsAnalytics = (
  catalog: CatalogAnalyticsData,
  records: UserRecord[],
  scope: RecordsAnalyticsScope,
  options: RecordsAnalyticsOptions = {}
): RecordsDashboardSummary => {
  const mode: AnalyticsMetricMode = options.mode ?? "activities";
  const approvalFilter: AnalyticsApprovalFilter = options.approvalFilter ?? "all";
  const hasBudgetCatalog = Array.isArray(options.budgetDetails);

  const frontById = new Map(catalog.fronts.map((front) => [front.ID_Frente, front]));
  const localityById = new Map(catalog.localities.map((locality) => [locality.ID_Localidad, locality]));
  const activityById = new Map(catalog.activities.map((activity) => [activity.ID_Actividad, activity]));
  const budgetByDetailId = new Map<number, BudgetDetailRecord>(
    (options.budgetDetails ?? []).map((item) => [item.id_detalle, item])
  );

  // Assign deterministic colors based on all distinct groups in catalog
  const allGroups = Array.from(
    new Set(catalog.activities.map((activity) => resolveActivityGroup(activity.Grupo)))
  ).sort(sortByLabel);
  const colorByGroup = new Map<string, string>();
  allGroups.forEach((grp, idx) => {
    colorByGroup.set(grp, GROUP_COLOR_PALETTE[idx % GROUP_COLOR_PALETTE.length]);
  });

  const recordCountByDetailId = new Map<number, number>();
  for (const rec of records) {
    if (typeof rec.id_detalle === "number" && matchesApprovalFilter(rec, approvalFilter)) {
      recordCountByDetailId.set(
        rec.id_detalle,
        (recordCountByDetailId.get(rec.id_detalle) ?? 0) + 1
      );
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

  const chartBucketByGroup = new Map<string, { total: number; completed: number }>();
  const seenChartDetailIds = new Set<number>();
  const seenOverallDetailIds = new Set<number>();
  let overallTotal = 0;
  let overallCompleted = 0;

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

    const recordCount = recordCountByDetailId.get(detail.ID_DetallesActividad) ?? 0;
    const budget = budgetByDetailId.get(detail.ID_DetallesActividad);
    const { scheduled, completed } = computeDetailProgress(
      recordCount,
      mode,
      budget,
      hasBudgetCatalog
    );

    if (scheduled <= 0) continue;

    // Chart slices ignore selectedGroup so sibling slices remain visible (dimmed) when one is selected
    if (
      !seenChartDetailIds.has(detail.ID_DetallesActividad) &&
      matchesScope(candidate, scope, { ignoreGroup: true })
    ) {
      seenChartDetailIds.add(detail.ID_DetallesActividad);
      const groupName = resolveActivityGroup(activity?.Grupo);
      let entry = chartBucketByGroup.get(groupName);
      if (!entry) {
        entry = { total: 0, completed: 0 };
        chartBucketByGroup.set(groupName, entry);
      }

      entry.total += scheduled;
      entry.completed += completed;
    }

    // Overall KPI totals honor the full scope (including selectedGroup)
    if (
      !seenOverallDetailIds.has(detail.ID_DetallesActividad) &&
      matchesScope(candidate, scope)
    ) {
      seenOverallDetailIds.add(detail.ID_DetallesActividad);
      overallTotal += scheduled;
      overallCompleted += completed;
    }
  }

  const normalizeMetric = (val: number) =>
    mode === "budget" ? Math.round(val * 100) / 100 : val;

  const sortedGroupNames = Array.from(chartBucketByGroup.keys()).sort(sortByLabel);
  const groups: GroupProgressMetric[] = sortedGroupNames
    .map((groupName, idx) => {
      const entry = chartBucketByGroup.get(groupName)!;
      const total = normalizeMetric(entry.total);
      const completed = normalizeMetric(Math.min(entry.total, entry.completed));
      const pending = normalizeMetric(Math.max(0, total - completed));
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
    })
    .filter((grp) => grp.total > 0);

  const totalScheduled = normalizeMetric(overallTotal);
  const completedCount = normalizeMetric(Math.min(overallTotal, overallCompleted));
  const pendingCount = normalizeMetric(Math.max(0, totalScheduled - completedCount));
  const overallPercentage =
    totalScheduled > 0 ? Math.min(100, (completedCount / totalScheduled) * 100) : 0;

  return {
    mode,
    unitLabel: mode === "budget" ? "soles" : hasBudgetCatalog ? "unidades" : "actividades",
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
