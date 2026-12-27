import type { LucideIcon } from "@lucide/solid";
import Cpu from "@lucide/solid/icons/cpu";
import HardDrive from "@lucide/solid/icons/hard-drive";
import Library from "@lucide/solid/icons/library";
import Network from "@lucide/solid/icons/network";
import Palette from "@lucide/solid/icons/palette";
import Server from "@lucide/solid/icons/server";
import Tags from "@lucide/solid/icons/tags";
import type { SettingKey } from "@/utils/settingsDescriptors";

export type Panel = {
  title: string;
  fields: readonly SettingKey[];
};

type SectionDefinition = {
  path: string;
  label: string;
  icon: LucideIcon;
  description: string;
  panels?: readonly Panel[];
};

export const sections = {
  library: {
    path: "/settings",
    label: "Library",
    icon: Library,
    description: "Choose where to find your media and how to scan it.",
    panels: [
      { title: "Media folders", fields: ["show_folders", "movie_folders"] },
      {
        title: "Library scanning",
        fields: [
          "use_season_episodes",
          "max_show_concurrency",
          "max_movie_concurrency",
          "max_asset_concurrency",
        ],
      },
    ],
  },
  metadata: {
    path: "/settings/metadata",
    label: "Metadata",
    icon: Tags,
    description: "Choose a language and connect metadata providers.",
    panels: [
      { title: "Language", fields: ["metadata_language"] },
      { title: "Provider credentials", fields: ["tmdb_key", "tvdb_key"] },
    ],
  },
  processing: {
    path: "/settings/processing",
    label: "Processing",
    icon: Cpu,
    description: "Configure transcoding, media analysis and intro detection.",
    panels: [
      {
        title: "Transcoding and analysis",
        fields: ["hw_accel", "ffmpeg_path", "ffprobe_path"],
      },
      {
        title: "Intro detection",
        fields: ["intro_min_duration", "intro_detection_ffmpeg_build"],
      },
    ],
  },
  network: {
    path: "/settings/network",
    label: "Network",
    icon: Network,
    description: "Manage connections and discovery on your local network.",
    panels: [
      { title: "Server access", fields: ["port"] },
      {
        title: "UPnP discovery",
        fields: ["upnp_enabled", "upnp_friendly_name", "upnp_ttl"],
      },
      { title: "Torrent search", fields: ["direct_tpb_connection"] },
    ],
  },
  system: {
    path: "/settings/system",
    label: "System",
    icon: Server,
    description: "Manage the web interface, telemetry and server defaults.",
    panels: [
      { title: "Web interface", fields: ["web_ui_path"] },
      { title: "Telemetry", fields: ["otel_endpoint"] },
    ],
  },
  resources: {
    path: "/settings/resources",
    label: "Resources",
    icon: HardDrive,
    description:
      "Review storage usage, media directories and transcoded videos.",
  },
  appearance: {
    path: "/settings/appearance",
    label: "Appearance",
    icon: Palette,
    description: "Choose or create a theme for this browser.",
  },
} as const satisfies Record<string, SectionDefinition>;

export type Section = (typeof sections)[keyof typeof sections];
export type ServerSection = Extract<Section, { panels: readonly Panel[] }>;

export const groups: { label: string; items: Section[] }[] = [
  {
    label: "Media",
    items: [sections.library, sections.metadata, sections.processing],
  },
  {
    label: "Server",
    items: [sections.network, sections.system, sections.resources],
  },
  { label: "Personal", items: [sections.appearance] },
];

export function sectionAt(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  return Object.values(sections).find((section) => section.path === path);
}
