import type { Schemas } from "./serverApi";

export type SettingKey = Exclude<
  Schemas["ConfigSchema"][number]["key"],
  "provod_key" | "provod_url"
>;

type Descriptor = {
  label: string;
  description: string;
  input?: "file" | "directory" | "folders" | "password";
};

export const SETTINGS: Record<SettingKey, Descriptor> = {
  intro_min_duration: {
    label: "Minimum intro duration",
    description:
      "Minimum length in seconds. Shorter values may pick up studio logos.",
  },
  intro_detection_ffmpeg_build: {
    label: "FFmpeg build for intro detection",
    description: "Select an FFmpeg build with Chromaprint support.",
    input: "file",
  },
  movie_folders: {
    label: "Movie directories",
    description: "Scan these folders for movies.",
    input: "folders",
  },
  port: {
    label: "Server port",
    description: "The port the server listens on for incoming connections.",
  },
  show_folders: {
    label: "Show directories",
    description: "Scan these folders for TV episodes.",
    input: "folders",
  },
  hw_accel: {
    label: "Hardware acceleration",
    description: "Use supported hardware to speed up transcoding.",
  },
  ffmpeg_path: {
    label: "FFmpeg path",
    description: "Select the executable used to transcode media.",
    input: "file",
  },
  ffprobe_path: {
    label: "FFprobe path",
    description: "Select the executable used to inspect media files.",
    input: "file",
  },
  tmdb_key: {
    label: "TMDB key",
    description: "API key for The Movie Database.",
    input: "password",
  },
  tvdb_key: {
    label: "TVDB key",
    description: "API key for TheTVDB.",
    input: "password",
  },
  direct_tpb_connection: {
    label: "Direct connection to The Pirate Bay",
    description: "Bypass the Provod proxy for torrent searches.",
  },
  web_ui_path: {
    label: "Web UI path",
    description: "Choose the directory containing the web interface files.",
    input: "directory",
  },
  upnp_enabled: {
    label: "Enable UPnP discovery",
    description: "Allow compatible devices to discover this server over SSDP.",
  },
  upnp_friendly_name: {
    label: "UPnP friendly name",
    description: "The server name shown on nearby devices.",
  },
  upnp_ttl: {
    label: "SSDP TTL",
    description: "Maximum number of network hops for discovery packets.",
  },
  metadata_language: {
    label: "Metadata language",
    description: "Preferred language for titles, descriptions and posters.",
  },
  otel_endpoint: {
    label: "OpenTelemetry endpoint",
    description:
      "OTLP destination for traces and metrics. Leave blank to disable export.",
  },
  use_season_episodes: {
    label: "Use season metadata for episodes",
    description:
      "Speed up large scans by using season data. Some episode details may be missing.",
  },
  max_show_concurrency: {
    label: "Concurrent show scans",
    description: "Maximum number of shows to fetch at once.",
  },
  max_movie_concurrency: {
    label: "Concurrent movie scans",
    description: "Maximum number of movies to fetch at once.",
  },
  max_asset_concurrency: {
    label: "Concurrent asset downloads",
    description: "Maximum number of media assets to download at once.",
  },
};
