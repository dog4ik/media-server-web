import { Link, linkOptions } from "@tanstack/solid-router";
import { createMemo, Show } from "solid-js";
import { AddToListMenu } from "@/components/Lists/AddToListMenu";
import { useMediaNotifications } from "@/context/NotificationContext";
import { invalidateListQueries, movieListItems } from "@/lib/lists";
import { useResetMetadata } from "@/lib/metadata";
import { Skeleton } from "@/ui/skeleton";
import type { ExtendedMovie } from "@/utils/library";
import { queryApi } from "@/utils/queryApi";
import { fullUrl } from "../../utils/serverApi";
import useToggle from "../../utils/useToggle";
import { MenuRow } from "../ContextMenu/Menu";
import MoreButton from "../ContextMenu/MoreButton";
import FallbackImage from "../FallbackImage";
import FixMetadata from "../FixMetadata";
import promptConfirm from "../modals/ConfirmationModal";
import { ContentPosterIconSet } from "./ContentPosterIconSet";
import { WatchProgressBar } from "./ProgressBar";

type Props = {
  movie: ExtendedMovie;
  onMarkWatched: () => void;
};

export function MovieCard(props: Props) {
  let [fixModal, toggleFixModal] = useToggle(false);
  function handleFix() {
    toggleFixModal(true);
  }

  const localUrl = () =>
    props.movie.provider === "local"
      ? fullUrl("/api/movie/{id}/poster", {
          path: { id: +props.movie.provider_id },
        })
      : undefined;

  let movieLinkOptions = createMemo(() =>
    linkOptions({
      to: "/movies/$id",
      params: { id: props.movie.provider_id },
      search: { provider: props.movie.provider },
    }),
  );

  let deleteMovie = queryApi.useMutation(
    "delete",
    "/api/local_movie/{id}",
    () => ({
      onSettled: () => queryApi.invalidateQueries("get", "/api/local_movies"),
    }),
  );

  let markExternalWatched = queryApi.useMutation(
    "post",
    "/api/history/external_mark_as_watched",
    () => ({
      onSuccess: () => onWatchStatusChange("Marked as watched"),
    }),
  );

  let markAsWatched = queryApi.useMutation(
    "put",
    "/api/metadata/{id}/history",
    () => ({
      onSuccess: () => onWatchStatusChange("Marked as watched"),
    }),
  );

  let markAsUnwatched = queryApi.useMutation(
    "delete",
    "/api/history/{id}",
    () => ({
      onSuccess: () => onWatchStatusChange("Marked as watched"),
    }),
  );

  let removeLiked = queryApi.useMutation(
    "delete",
    "/api/lists/saved/remove/{metadata_id}",
    () => ({
      onSettled: invalidateListQueries,
    }),
  );

  let removeWatchlist = queryApi.useMutation(
    "delete",
    "/api/lists/watchlist/remove/{metadata_id}",
    () => ({
      onSettled: invalidateListQueries,
    }),
  );

  let likedList = () =>
    props.movie.local?.lists.find((l) => l.kind === "saved");
  let watchList = () =>
    props.movie.local?.lists.find((l) => l.kind === "watchlist");

  let notificator = useMediaNotifications();

  let notify = (message: string) => notificator(props.movie, message);
  let resetMetadata = useResetMetadata(
    "/api/movie/{id}/reset_metadata",
    notify,
  );

  let onWatchStatusChange = (message: string) => {
    notify(message);
    props.onMarkWatched?.();
  };

  return (
    <>
      <Show when={fixModal()}>
        <FixMetadata
          open={fixModal()}
          contentType="movie"
          targetId={props.movie.local?.id!}
          initialSearch={props.movie.title}
          onClose={() => toggleFixModal(false)}
        />
      </Show>
      <div class="w-full space-y-2">
        <div class="aspect-poster relative block w-full overflow-hidden rounded-xl">
          <Link {...movieLinkOptions()}>
            <FallbackImage
              fluid
              alt="Movie poster"
              srcList={[localUrl(), props.movie.poster ?? undefined]}
              class="rounded-xl"
              width={312}
              height={415}
            />
          </Link>
          <ContentPosterIconSet
            liked={likedList()}
            onRemoveLike={() => {
              if (props.movie.local?.metadata_id) {
                removeLiked.mutate({
                  params: {
                    path: { metadata_id: props.movie.local.metadata_id },
                  },
                });
              }
            }}
            watch={watchList()}
            onRemoveWatched={() => {
              if (props.movie.local?.metadata_id) {
                removeWatchlist.mutate({
                  params: {
                    path: { metadata_id: props.movie.local.metadata_id },
                  },
                });
              }
            }}
            localLink={
              props.movie.local?.id && props.movie.local?.videos_count > 0
                ? linkOptions({
                    to: "/movies/$id",
                    search: { provider: "local" },
                    params: { id: props.movie.local?.id.toString() },
                  })
                : undefined
            }
          />
          <Show
            when={
              (props.movie.local?.local_duration ?? props.movie.runtime) &&
              props.movie.local?.history
            }
          >
            <WatchProgressBar
              history={props.movie.local?.history!}
              runtime={
                props.movie.local?.local_duration ?? props.movie.runtime!
              }
            />
          </Show>
        </div>
        <div class="flex items-center justify-between">
          <Link
            title={props.movie.title}
            class="text-md truncate"
            {...movieLinkOptions()}
          >
            {props.movie.title}
          </Link>
          <MoreButton>
            <AddToListMenu
              items={() => movieListItems(props.movie)}
              memberships={() => props.movie.local?.lists}
              metadataId={() => props.movie.local?.metadata_id}
              onAdded={(name) => notify(`Added to ${name}`)}
              onRemoved={(name) => notify(`Removed from ${name}`)}
            />
            <Show when={props.movie.provider === "local"}>
              <MenuRow onClick={handleFix}>Fix metadata</MenuRow>
              <MenuRow
                disabled={resetMetadata.isPending}
                onClick={() =>
                  resetMetadata.mutate({
                    params: { path: { id: +props.movie.provider_id } },
                  })
                }
              >
                Reset metadata
              </MenuRow>
              <MenuRow
                variant="destructive"
                onClick={() =>
                  promptConfirm(
                    `Are you sure you want to delete ${props.movie.title}?`,
                  ).then(
                    (confirmed) =>
                      confirmed &&
                      deleteMovie.mutate({
                        params: { path: { id: +props.movie.provider_id } },
                      }),
                  )
                }
              >
                Delete movie
              </MenuRow>
            </Show>
            <Show when={props.movie.local?.id === undefined}>
              <MenuRow
                onClick={() =>
                  markExternalWatched.mutate({
                    body: {
                      content: { content_type: "movie" },
                      provider_id: props.movie.provider_id,
                      provider: props.movie.provider,
                    },
                  })
                }
              >
                Mark as watched
              </MenuRow>
            </Show>

            <Show when={props.movie.local?.history?.id}>
              {(history_id) => (
                <MenuRow
                  onClick={() =>
                    markAsUnwatched.mutate({
                      params: {
                        path: { id: history_id() },
                      },
                    })
                  }
                >
                  Mark as unwatched
                </MenuRow>
              )}
            </Show>

            <Show
              when={
                !props.movie.local?.history?.is_finished &&
                props.movie.local?.metadata_id
              }
            >
              {(metadata_id) => (
                <MenuRow
                  onClick={() =>
                    markAsWatched.mutate({
                      params: {
                        path: { id: metadata_id() },
                      },
                      body: {
                        time: 0,
                        is_finished: true,
                      },
                    })
                  }
                >
                  Mark as watched
                </MenuRow>
              )}
            </Show>
          </MoreButton>
        </div>
      </div>
    </>
  );
}

export function MovieCardSkeleton() {
  return (
    <div class="w-full space-y-2">
      <Skeleton class="aspect-poster h-auto w-full rounded-xl" />

      <div class="flex items-center justify-between">
        <Skeleton class="h-4 w-32" />
        <Skeleton class="h-6 rounded-full" />
      </div>
    </div>
  );
}
