import { useNotifications } from "@/context/NotificationContext";
import { queryApi } from "@/utils/queryApi";

export function useDeleteVideo() {
  const notify = useNotifications();

  return queryApi.useMutation("delete", "/api/video/{id}", () => ({
    onSuccess: () => {
      // Movie and episode cards use videos_count to link to local copies.
      queryApi.invalidateQueries("get", "/api/local_movies");
      queryApi.invalidateQueries("get", "/api/show/{id}/{season}");
      queryApi.invalidateQueries("get", "/api/lists/{id}/items");
      queryApi.invalidateQueries("get", "/api/search/content");
      queryApi.invalidateQueries("get", "/api/history/suggest/movies");
      queryApi.invalidateQueries("get", "/api/history/suggest/shows");
      return queryApi.invalidateQueries("get", "/api/video/by_content");
    },
    onError: (error) => {
      let message = "Failed to delete video";
      if (error.message) {
        message += ` (${error.message})`;
      }
      notify(message);
    },
  }));
}

/** Deleting an episode can also remove its season or the whole show */
export function invalidateEpisodeDeleteQueries() {
  queryApi.invalidateQueries("get", "/api/show/{id}/{season}");
  queryApi.invalidateQueries("get", "/api/show/{id}");
  queryApi.invalidateQueries("get", "/api/local_shows");
  queryApi.invalidateQueries("get", "/api/history/suggest/shows");
  queryApi.invalidateQueries("get", "/api/history");
}

type DeleteEpisodeOptions = {
  onDeleted?: () => void;
};

export function useDeleteEpisode(opts?: DeleteEpisodeOptions) {
  return queryApi.useMutation("delete", "/api/local_episode/{id}", () => ({
    onSuccess: () => opts?.onDeleted?.(),
    onSettled: invalidateEpisodeDeleteQueries,
  }));
}
