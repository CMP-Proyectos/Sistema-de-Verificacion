import type { ActivityRecord, ProjectRecord } from "../../services/dataService";
import type { UserRecord } from "../../types/records.types";
import { useRecordFilters, type UseRecordFiltersResult } from "./useRecordFilters";

type ToastType = "success" | "error" | "info";

type UseGalleryFlowParams = {
  userRecords: UserRecord[];
  projects: ProjectRecord[];
  activities: ActivityRecord[];
  showToast: (msg: string, type: ToastType) => void;
};

export type UseGalleryFlowResult = UseRecordFiltersResult<UserRecord> & {
  globalError: string | null;
};

export function useGalleryFlow({
  userRecords,
  projects: rawProjects,
}: UseGalleryFlowParams): UseGalleryFlowResult {
  const filterState = useRecordFilters(userRecords, rawProjects);

  return {
    ...filterState,
    globalError: null,
  };
}
