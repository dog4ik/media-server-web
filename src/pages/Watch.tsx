import { getRouteApi, Link, linkOptions } from "@tanstack/solid-router";
import {
  createEffect,
  createMemo,
  onCleanup,
  type ParentProps,
  Show,
} from "solid-js";
import { useNotificationsContext } from "@/context/NotificationContext";
import { MediaSessionState } from "@/lib/mediaSession";
import {
  type ExtendedEpisode,
  extendEpisode,
  extendMovie,
  type Media,
  Video,
} from "@/utils/library";
import tracing from "@/utils/tracing";
import VideoPlayer, { type NextVideo } from "../components/VideoPlayer";
import { NotFoundError, notifyResponseErrors } from "../utils/errors";
import { formatSE } from "../utils/formats";
import { fullUrl, type Schemas, server } from "../utils/serverApi";
import TracksSelectionProvider from "./Watch/TracksSelectionContext";
import WatchSessionProvider from "./Watch/WatchSessionContext";

export type SubtitlesOrigin = "container" | "api" | "local" | "imported";

export type Subtitle = {
  fetch: () => Promise<string>;
  origin: SubtitlesOrigin;
  language?: Schemas["DetailedSubtitleTrack"]["language"];
};

type WatchProps = {
  videos: Video[];
  media?: Media;
  intro?: Schemas["Intro"];
  history?: Schemas["History"];
  next?: NextVideo;
} & ParentProps;

function movieMediaSessionMetadata(movie: Schemas["Movie"]) {
  let posterUrl = fullUrl("/api/movie/{id}/poster", {
    path: { id: +movie.provider_id },
  });
  let artwork: NonNullable<MediaMetadataInit["artwork"]> = [];
  let moviePosterSize = "120x180";
  artwork.push({
    src: posterUrl,
    sizes: moviePosterSize,
    type: "image/jpeg",
  });
  if (movie.poster) {
    artwork.push({
      src: movie.poster,
      sizes: moviePosterSize,
      type: "image/jpeg",
    });
  }
  return new MediaMetadata({
    title: movie.title,
    artwork: artwork,
  });
}

export function WatchMovie() {
  let route = getRouteApi("/watch/movies/$id/watch");
  let params = route.useParams();
  const data = route.useLoaderData();
  const movie = createMemo(() => extendMovie(data().movie));
  const videos = createMemo(() =>
    data().videos.map((video) => new Video(video)),
  );

  createEffect(
    () =>
      "mediaSession" in navigator
        ? movieMediaSessionMetadata(movie())
        : undefined,
    (metadata) => {
      if (metadata) navigator.mediaSession.metadata = metadata;
    },
  );

  return (
    <Watch
      history={movie().local?.history ?? undefined}
      media={movie()}
      videos={videos()}
    >
      <div class="absolute top-5 left-5">
        <Link
          to={"/movies/$id"}
          params={{ id: params().id }}
          search={{ provider: movie().provider }}
        >
          <span class="text-2xl hover:underline">{movie().title}</span>
        </Link>
      </div>
    </Watch>
  );
}

function showMediaSessionMetadata(
  episode: ExtendedEpisode,
  show: Schemas["Show"],
) {
  let posterUrl = fullUrl("/api/episode/{id}/poster", {
    path: { id: +episode.provider_id },
  });
  let artwork: NonNullable<MediaMetadataInit["artwork"]> = [];
  let episodePosterSize = "342x192";
  artwork.push({
    src: posterUrl,
    sizes: episodePosterSize,
    type: "image/jpeg",
  });
  if (episode.poster) {
    artwork.push({
      src: episode.poster,
      sizes: episodePosterSize,
      type: "image/jpeg",
    });
  }
  return new MediaMetadata({
    title: `S${formatSE(episode.season_number)}E${formatSE(episode.number)}: ${episode.title}`,
    artist: show?.title,
    artwork: artwork,
  });
}

export function WatchShow() {
  let route = getRouteApi("/watch/shows/$id/$season/$episode/watch");
  let params = route.useParams();

  const data = route.useLoaderData();
  const episode = createMemo(() => extendEpisode(data().episode, params().id));
  const videos = createMemo(() =>
    data().videos.map((video) => new Video(video)),
  );
  const nextEpisode = createMemo<NextVideo | undefined>(() => {
    const next = data().nextEpisode;
    if (!next) return undefined;
    return {
      url: linkOptions({
        to: "/shows/$id/$season/$episode/watch",
        params: {
          id: params().id,
          season: next.season_number.toString(),
          episode: next.number.toString(),
        },
        search: { video_id: 0, variant_id: undefined },
      }),
      nextTitle: `S${formatSE(next.season_number)}E${formatSE(next.number)}`,
    };
  });

  createEffect(
    () => {
      const episodeData = episode();
      const showData = data().show;
      return "mediaSession" in navigator && showData
        ? showMediaSessionMetadata(episodeData, showData)
        : undefined;
    },
    (metadata) => {
      if (metadata) navigator.mediaSession.metadata = metadata;
    },
  );

  return (
    <Watch
      history={episode().local?.history ?? undefined}
      intro={episode().local?.intro ?? undefined}
      media={episode()}
      next={nextEpisode()}
      videos={videos()}
    >
      <div class="absolute top-5 left-5 flex flex-col">
        <span class="text-2xl">{episode().title}</span>
        <div class="flex gap-2">
          <Link
            to={"/shows/$id"}
            params={{ id: params().id }}
            search={{ provider: "local" }}
          >
            <span class="text-sm hover:underline">{data().show?.title}</span>
          </Link>
          <Link
            to={"/shows/$id"}
            params={{ id: params().id }}
            search={{ provider: "local", season: +params().season }}
          >
            <span class="text-sm hover:underline">
              Season {episode().season_number}
            </span>
          </Link>
          <Link
            to={"/shows/$id/$season/$episode"}
            params={{
              id: params().id,
              season: params().season,
              episode: params().episode,
            }}
            search={{ provider: "local" }}
          >
            <span class="text-sm hover:underline">
              Episode {episode().number}
            </span>
          </Link>
        </div>
      </div>
    </Watch>
  );
}

export type StreamParams = (
  | {
      method: "hls";
      audioCodec?: string;
      videoCodec?: string;
    }
  | {
      method: "direct";
      watchUrl: string;
    }
) & {
  streamId: string;
};

function Watch(props: WatchProps) {
  // todo: delegate a separate route
  let route = getRouteApi("/watch");
  let search = route.useSearch();

  let video = createMemo(() => {
    let query = search().video_id;
    if (props.videos.length === 0) {
      throw new NotFoundError("videos length is 0");
    }
    if (query) {
      return (
        props.videos.find((v) => v.details.id === query) ?? props.videos[0]
      );
    }
    return props.videos[0];
  });

  const session = createMemo(
    () => new MediaSessionState(video(), search().variant_id),
  );
  return (
    <Show when={session()} keyed>
      {(mediaSession) => (
        <WatchPlayback
          mediaSession={mediaSession}
          media={props.media}
          history={props.history}
          intro={props.intro}
          next={props.next}
        >
          {props.children}
        </WatchPlayback>
      )}
    </Show>
  );
}

function WatchPlayback(
  props: Omit<WatchProps, "videos"> & { mediaSession: MediaSessionState },
) {
  const [, { addNotification }] = useNotificationsContext();
  const video = () => props.mediaSession.video;

  function handleUnload() {
    void props.mediaSession
      .close()
      .then(
        (response) =>
          response &&
          notifyResponseErrors(
            addNotification,
            "clean up watch session",
            props.media,
          )(response),
      )
      .catch((error) => tracing.warn({ error }, "Failed to clean up playback"));
  }

  window.addEventListener("beforeunload", handleUnload);
  onCleanup(() => {
    window.removeEventListener("beforeunload", handleUnload);
    handleUnload();
  });

  function updateHistory(time: number) {
    if (!props.media) return;
    // convert to ms
    time = time * 1000;
    let totalDuration = video().details.duration;
    if (!totalDuration) return;
    let is_finished = (time / totalDuration) * 100 >= 90;

    server.PUT("/api/metadata/{id}/history", {
      body: { time: Math.floor(time), is_finished },
      params: {
        path: { id: +props.media.local?.metadata_id! },
        query: { id: props.mediaSession.session?.id },
      },
    });
  }

  return (
    <WatchSessionProvider>
      <TracksSelectionProvider video={props.mediaSession}>
        <VideoPlayer
          mediaSession={props.mediaSession}
          intro={props.intro}
          nextVideo={props.next}
          chapters={video().details.chapters}
          initialTime={(props.history?.time ?? 0) / 1000}
          initialDuration={video().details.duration}
          onHistoryUpdate={updateHistory}
          previews={
            video().details.previews_count > 0
              ? {
                  previewsAmount: video().details.previews_count,
                  videoId: video().details.id,
                }
              : undefined
          }
        >
          {props.children}
        </VideoPlayer>
      </TracksSelectionProvider>
    </WatchSessionProvider>
  );
}
