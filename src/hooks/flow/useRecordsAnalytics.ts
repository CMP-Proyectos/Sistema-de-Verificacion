import { useEffect, useMemo, useState } from "react";
import { db } from "../../services/db_local";
import type { UserRecord } from "../../types/records.types";
import {
  computeRecordsAnalytics,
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

export function useRecordsAnalytics(
  records: UserRecord[],
  scope: RecordsAnalyticsScope
): {
  summary: RecordsDashboardSummary;
  isLoadingCatalog: boolean;
} {
  const [catalogData, setCatalogData] = useState<CatalogAnalyticsData>(EMPTY_CATALOG);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);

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
      computeRecordsAnalytics(catalogData, records, {
        selectedProjectId,
        selectedItem,
        selectedFrontId,
        selectedLocalityId,
        selectedSubstation,
        selectedStructure,
        selectedGroup,
        selectedActivityId,
      }),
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
    ]
  );

  return {
    summary,
    isLoadingCatalog,
  };
}
