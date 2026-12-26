import { formatSE } from "@/utils/formats";
import type { Schemas } from "@/utils/serverApi";

type Provider = Schemas["TorrentIndexIdentifier"];
type TitledMedia = Pick<Schemas["Show"], "title" | "locale_metadata">;

type SearchQueries = {
  initial: string;
  suggestions: string[];
};

export type TorrentQueries = (provider: Provider) => SearchQueries;

// TPB does not like some characters in the titles
function sanitizeTpbTitle(title: string) {
  for (const char of [":", "-", "'"]) {
    title = title.replaceAll(char, "");
  }
  return title;
}

function searchTitles(provider: Provider, media: TitledMedia) {
  let title = media.title.trim();
  let originalTitle = media.locale_metadata?.original_title?.trim() || title;
  if (provider === "tpb") {
    return {
      title: sanitizeTpbTitle(title),
      originalTitle: sanitizeTpbTitle(originalTitle),
    };
  }
  return { title, originalTitle };
}

export function titleQueries(
  provider: Provider,
  media: TitledMedia,
): SearchQueries {
  let { title, originalTitle } = searchTitles(provider, media);
  let initial = originalTitle;
  if (provider === "tpb") initial = title;
  return { initial, suggestions: [...new Set([originalTitle, title])] };
}

export function seasonQueries(
  provider: Provider,
  show: TitledMedia,
  season: number,
): SearchQueries {
  let { title, originalTitle } = searchTitles(provider, show);
  let longSeason = `Season ${season}`;
  let shortSeason = `S${formatSE(season)}`;
  let initial = `${title} ${longSeason}`;
  if (provider === "rutracker") {
    initial = `${originalTitle} Сезон: ${season}`;
  } else if (provider === "nyaa") {
    initial = `${title} ${shortSeason}`;
  }
  let suggestions = [...new Set([originalTitle, title])].flatMap((name) => [
    `${name} ${longSeason}`,
    `${name} ${shortSeason}`,
  ]);
  return { initial, suggestions };
}

export function episodeQueries(
  provider: Provider,
  show: TitledMedia,
  episode: Pick<Schemas["Episode"], "season_number" | "number">,
): SearchQueries {
  let { title, originalTitle } = searchTitles(provider, show);
  let code = `S${formatSE(episode.season_number)}E${formatSE(episode.number)}`;
  let titleQuery = `${title} ${code}`;
  let originalQuery = `${originalTitle} ${code}`;
  let initial = titleQuery;
  if (provider === "rutracker") initial = originalQuery;
  return { initial, suggestions: [...new Set([originalQuery, titleQuery])] };
}
