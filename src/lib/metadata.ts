import { queryApi } from "@/utils/queryApi";
import { invalidateListQueries } from "./lists";

export function useResetMetadata(
  path: "/api/movie/{id}/reset_metadata" | "/api/show/{id}/reset_metadata",
  notify: (message: string) => void,
) {
  return queryApi.useMutation("post", path, () => ({
    onSuccess: () => {
      notify("Metadata reset");
      invalidateListQueries();
      queryApi.invalidateQueries("get", "/api/video/by_content");
    },
    onError: (error) => {
      let message = "Failed to reset metadata";
      if (error.message) {
        message += ` (${error.message})`;
      }
      notify(message);
    },
  }));
}
