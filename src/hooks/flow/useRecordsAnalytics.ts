import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchBudgetDetailsByLocalityIds,
  type BudgetDetailRecord,
} from "../../services/dataService";
import { db } from "../../services/db_local";
import type { UserRecord } from "../../types/records.types";
import {
  computeRecordsAnalytics,
  type AnalyticsApprovalFilter,
  type AnalyticsMetricMode,
  type CatalogAnalyticsData,
  type RecordsAnalyticsScope,
  type RecordsDashboardSummary,
} from "../../utils/recordsAnalytics";

const EMPTY_CATALOG: CatalogAnalyticsData = {
  fronts: [],
  localities: [],
  details: [],
  activities: [],
};

export type UseRecordsAnalyticsOptions = {
  mode?: AnalyticsMetricMode;
  approvalFilter?: AnalyticsApprovalFilter;
};

export function useRecordsAnalytics(
  records: UserRecord[],
  scope: RecordsAnalyticsScope,
  options: UseRecordsAnalyticsOptions = {}
): {
  summary: RecordsDashboardSummary;
  isLoadingCatalog: boolean;
  isLoadingBudget: boolean;
  hasBudgetData: boolean;
  budgetError: string | null;
  reloadBudgetData: () => void;
} {
  const mode: AnalyticsMetricMode = options.mode ?? "budget";
  const approvalFilter: AnalyticsApprovalFilter = options.approvalFilter ?? "all";

  const [catalogData, setCatalogData] = useState<CatalogAnalyticsData>(EMPTY_CATALOG);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [budgetDetails, setBudgetDetails] = useState<BudgetDetailRecord[] | null>(null);
  const [isLoadingBudget, setIsLoadingBudget] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [budgetRefreshTick, setBudgetRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadCatalog = async () => {
      setIsLoadingCatalog(true);
      try {
        const [fronts, localities, details, activities] = await Promise.all([
          db.catalog_fronts.toArray(),
          db.catalog_localities.toArray(),
          db.catalog_details.toArray(),
          db.catalog_activities.toArray(),
        ]);

        if (!cancelled) {
          setCatalogData({ fronts, localities, details, activities });
        }
      } catch (err) {
        console.warn("[useRecordsAnalytics] Error leyendo catálogo local:", err);
      } finally {
        if (!cancelled) {
          setIsLoadingCatalog(false);
        }
      }
    };

    void loadCatalog();

    return () => {
      cancelled = true;
    };
  }, [records.length]);

  const localityIdsKey = useMemo(() => {
    const ids = Array.from(new Set(catalogData.localities.map((loc) => loc.ID_Localidad))).sort(
      (a, b) => a - b
    );
    return ids.join(",");
  }, [catalogData.localities]);

  useEffect(() => {
    if (!localityIdsKey) {
      setBudgetDetails(null);
      setBudgetError(null);
      setIsLoadingBudget(false);
      return;
    }

    let cancelled = false;
    const localityIds = localityIdsKey.split(",").map(Number).filter(Number.isFinite);

    const loadBudgetView = async () => {
      setIsLoadingBudget(true);
      setBudgetError(null);
      try {
        const rows = await fetchBudgetDetailsByLocalityIds(localityIds, {
          forceRefresh: budgetRefreshTick > 0,
        });
        if (!cancelled) {
          setBudgetDetails(rows);
        }
      } catch (err) {
        console.warn("[useRecordsAnalytics] Error consultando vista_presupuesto_detalles:", err);
        if (!cancelled) {
          setBudgetDetails(null);
          setBudgetError("No se pudo cargar la vista de presupuesto en línea.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingBudget(false);
        }
      }
    };

    void loadBudgetView();

    return () => {
      cancelled = true;
    };
  }, [localityIdsKey, budgetRefreshTick]);

  const reloadBudgetData = useCallback(() => {
    setBudgetRefreshTick((prev) => prev + 1);
  }, []);

  const {
    selectedProjectId,
    selectedItem,
    selectedFrontId,
    selectedLocalityId,
    selectedSubstation,
    selectedStructure,
    selectedGroup,
    selectedActivityId,
  } = scope;

  const summary = useMemo(
    () =>
      computeRecordsAnalytics(
        catalogData,
        records,
        {
          selectedProjectId,
          selectedItem,
          selectedFrontId,
          selectedLocalityId,
          selectedSubstation,
          selectedStructure,
          selectedGroup,
          selectedActivityId,
        },
        {
          mode,
          budgetDetails,
          approvalFilter,
        }
      ),
    [
      catalogData,
      records,
      selectedProjectId,
      selectedItem,
      selectedFrontId,
      selectedLocalityId,
      selectedSubstation,
      selectedStructure,
      selectedGroup,
      selectedActivityId,
      mode,
      budgetDetails,
      approvalFilter,
    ]
  );

  return {
    summary,
    isLoadingCatalog,
    isLoadingBudget,
    hasBudgetData: Array.isArray(budgetDetails) && budgetDetails.length > 0,
    budgetError,
    reloadBudgetData,
  };
}
