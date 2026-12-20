import { skipToken, useQuery } from "@tanstack/solid-query";
import {
  createContext,
  createMemo,
  createSignal,
  type ParentProps,
  useContext,
} from "solid-js";
import type { MediaSessionState } from "@/lib/mediaSession";
import { throwResponseErrors } from "@/utils/errors";
import { type Schemas, server } from "@/utils/serverApi";
import tracing from "@/utils/tracing";

type TracksSelectionContextType = ReturnType<typeof createSelectionContext>;

export const TracksSelectionContext =
  createContext<TracksSelectionContextType>();

export const useTracksSelection = () => {
  let context = useContext(TracksSelectionContext);
  if (!context) {
    let m = "Tracks selection context is not available";
    tracing.error(m);
    throw new Error(m);
  }
  return context;
};

export type SelectedSubtitleTrack =
  | {
      origin: "container";
      track: Schemas["DetailedSubtitleTrack"];
    }
  | {
      origin: "external";
      id: number;
    }
  | {
      origin: "imported";
      text: string;
    };

type TracksSelection = {
  audio?: Schemas["DetailedAudioTrack"];
  video?: Schemas["DetailedVideoTrack"];
  subtitles?: SelectedSubtitleTrack;
};

function elementVideoTracks(video: HTMLVideoElement) {
  if ("videoTracks" in video) {
    return video.videoTracks as { enabled: boolean }[];
  }
}

export function isBrowserVideoTracksSupported() {
  return "videoTracks" in HTMLVideoElement.prototype;
}

export function isBrowserAudioTracksSupported() {
  return "audioTracks" in HTMLVideoElement.prototype;
}

function createSelectionContext(session: () => MediaSessionState) {
  let video = createMemo(() => session().video);
  const [audio, setAudio] = createSignal(() => video().defaultAudio());
  const [selectedVideo, setVideo] = createSignal(() => video().defaultVideo());
  const [subtitles, setSubtitles] = createSignal<
    SelectedSubtitleTrack | undefined
  >(() => {
    const track = video().defaultSubtitles();
    return track ? { origin: "container" as const, track } : undefined;
  });
  const store: TracksSelection = {
    get audio() {
      return audio();
    },
    get video() {
      return selectedVideo();
    },
    get subtitles() {
      return subtitles();
    },
  };

  const fetchedSubtitles = useQuery<string>(() => {
    const sub = subtitles();
    if (sub?.origin === "external") {
      const id = sub.id;
      return {
        queryKey: ["subtitles", "external", id],
        queryFn: ({ signal }) =>
          server
            .GET("/api/subtitles/{id}", {
              params: { path: { id } },
              parseAs: "text",
              signal,
            })
            .then(throwResponseErrors),
        throwOnError: false,
      };
    }
    if (sub?.origin === "container") {
      const { id, subtitle_tracks } = video().details;
      const number = subtitle_tracks.indexOf(sub.track);
      return {
        queryKey: ["subtitles", "container", id, number],
        queryFn:
          number < 0
            ? skipToken
            : ({ signal }) =>
                server
                  .GET("/api/video/{id}/pull_subtitle", {
                    params: { path: { id }, query: { number } },
                    parseAs: "text",
                    signal,
                  })
                  .then(throwResponseErrors),
        throwOnError: false,
      };
    }
    return { queryKey: ["subtitles", null], queryFn: skipToken };
  });

  const subtitleText = createMemo(() => {
    const sub = subtitles();
    if (sub?.origin === "imported") return sub.text;
    if (sub && fetchedSubtitles.isSuccess) return fetchedSubtitles.data;
  });

  function selectAudioTrack(index: number) {
    if (index >= video().details.audio_tracks.length) {
      tracing.error(
        `Selected audio track is out of bounds ${index + 1}/${video().details.audio_tracks.length}`,
      );
      return;
    }
    setAudio(video().details.audio_tracks[index]);
    const selectedVideoTrack = store.video;
    let videoTrackIndex = selectedVideoTrack
      ? video().details.video_tracks.indexOf(selectedVideoTrack)
      : -1;
    session().changeConfiguration({
      audio_track: index,
      video_track: videoTrackIndex === -1 ? 0 : videoTrackIndex,
    });
  }

  function audioTracks() {
    return video().details.audio_tracks;
  }

  function selectVideoTrack(index: number, element?: HTMLVideoElement) {
    if (index >= video().details.video_tracks.length) {
      tracing.error(
        `Selected video track is out of bounds ${index + 1}/${video().details.video_tracks.length}`,
      );
      return;
    }
    if (element) {
      elementVideoTracks(element)?.forEach((t, i) => {
        t.enabled = i === index;
      });
    }
    setVideo(video().details.video_tracks[index]);
  }

  function videoTracks() {
    return video().details.video_tracks;
  }

  function selectContainerSubtitlesTrack(index: number) {
    tracing.trace({ index }, "Selecting container subtitles");
    if (index >= video().details.subtitle_tracks.length) {
      tracing.error(
        `Selected subtitles track is out of bounds ${index + 1}/${video().details.subtitle_tracks.length}`,
      );
      return;
    }
    setSubtitles({
      origin: "container",
      track: video().details.subtitle_tracks[index],
    });
  }

  function selectExternalSubtitlesTrack(id: number) {
    tracing.trace({ id }, "Selecting external subtitles");
    setSubtitles({ origin: "external", id });
  }

  function selectImportedSubtitlesTrack(text: string) {
    setSubtitles({ origin: "imported", text });
  }

  function unsetSubtitlesTrack() {
    setSubtitles(undefined);
  }

  function containerSubtitlesTracks() {
    return video().details.subtitle_tracks;
  }

  function externalSubtitlesTracks() {
    return video().details.subtitles;
  }

  return [
    {
      tracks: store,
      subtitleText,
      videoTracks,
      audioTracks,
      containerSubtitlesTracks,
      externalSubtitlesTracks,
    },
    {
      selectVideoTrack,
      selectAudioTrack,
      selectContainerSubtitlesTrack,
      selectExternalSubtitlesTrack,
      selectImportedSubtitlesTrack,
      unsetSubtitlesTrack,
    },
  ] as const;
}

type Props = { video: MediaSessionState } & ParentProps;

export default function TracksSelectionProvider(props: Props) {
  let context = () => createSelectionContext(() => props.video);
  return (
    <TracksSelectionContext value={context()}>
      {props.children}
    </TracksSelectionContext>
  );
}
