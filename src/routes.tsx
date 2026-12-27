import {
  noop,
  QueryClientProvider,
  type QueryExecuteOptions,
  type QueryKey,
} from "@tanstack/solid-query";
import {
  createRootRouteWithContext,
  createRoute,
  HeadContent,
  linkOptions,
  Outlet,
} from "@tanstack/solid-router";
import { TanStackRouterDevtools } from "@tanstack/solid-router-devtools";
import { Loading } from "solid-js";
import { DescriptionSkeleton } from "@/components/Description";
import { ErrorComponent } from "@/components/Error";
import { ColorSettingsPage } from "@/pages/Settings/ClientSettings";
import {
  type Crumb,
  EpisodeTitleCrumb,
  ListTitleCrumb,
  MovieTitleCrumb,
  ShowTitleCrumb,
} from "./components/Breadcrumbs";
import { DEFAULT_FILTER_STATE } from "./components/ContentFilterBar";
import SettingsProvider from "./context/SettingsContext";
import Layout from "./Layout";
import PageLayout from "./layouts/PageLayout";
import { SettingsLayout } from "./layouts/SettingsLayout";
import WatchLayout from "./layouts/WatchLayout";
import Dashboard from "./pages/Dashboard";
import Episode from "./pages/Episode";
import Home from "./pages/Home";
import ListDetails from "./pages/ListDetails";
import Lists from "./pages/Lists";
import Movie from "./pages/Movie";
import Movies from "./pages/Movies";
import SearchPage from "./pages/Search";
import ServerSettingsPage from "./pages/Settings";
import History from "./pages/Settings/History";
import { ResourcesPage } from "./pages/Settings/Resources";
import {
  type Section,
  type ServerSection,
  sections,
} from "./pages/Settings/sections";
import ShowPage from "./pages/Show";
import Shows from "./pages/Shows";
import TestPage from "./pages/TestPage";
import Torrent from "./pages/Torrent";
import { WatchMovie, WatchShow } from "./pages/Watch";
import { queryApi, queryClient } from "./utils/queryApi";
import type { Schemas } from "./utils/serverApi";
import tracing from "./utils/tracing";

type RouterContext = {
  crumbs?: Crumb[];
};

declare module "@tanstack/solid-router" {
  interface StaticDataRouteOption {
    backdrop?: boolean;
  }
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <HeadContent />
      <QueryClientProvider client={queryClient}>
        <Layout>
          <Outlet />
        </Layout>
        <TanStackRouterDevtools />
      </QueryClientProvider>
    </>
  ),
  errorComponent: (props) => (
    <ErrorComponent err={props.error} reset={props.reset} />
  ),
  head: () => metaHead("", "Web interface for your media server."),
});

const pageRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "page",
  component: () => (
    <PageLayout>
      <Loading>
        <Outlet />
      </Loading>
    </PageLayout>
  ),
});

const watchRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "watch",
  component: () => (
    <WatchLayout>
      <Outlet />
    </WatchLayout>
  ),
  validateSearch: validateWatchParams,
});

const PROVIDERS: Schemas["MetadataProvider"][] = [
  "local",
  "tmdb",
  "tvdb",
  "imdb",
];

function isProvider(value: unknown): value is Schemas["MetadataProvider"] {
  return PROVIDERS.includes(value as Schemas["MetadataProvider"]);
}

type MediaProviderParam = { provider: Schemas["MetadataProvider"] };

function validateProviderParam(
  search: Record<string, unknown>,
): MediaProviderParam {
  let provider = search.provider;
  if (isProvider(provider)) {
    return { provider };
  } else {
    return { provider: "local" };
  }
}

type SeasonParams = { provider: Schemas["MetadataProvider"]; season?: number };

function validateSeasonParams(search: Record<string, unknown>): SeasonParams {
  let { provider } = validateProviderParam(search);
  if (typeof search.season === "string") {
    return { provider, season: +search.season };
  } else {
    return { provider };
  }
}

type SearchParams = { provider?: Schemas["MetadataProvider"]; search: string };

function validateSearchParams(search: Record<string, unknown>): SearchParams {
  let provider: Schemas["MetadataProvider"] | undefined;
  if (isProvider(search.provider)) {
    provider = search.provider;
  }
  let searchQuery = "";
  if (typeof search.search === "string") {
    searchQuery = search.search;
  }
  return { provider, search: searchQuery };
}

type WatchParams = { variant_id?: string; video_id: number };

function validateWatchParams(search: Record<string, unknown>): WatchParams {
  let variant_id: string | undefined;
  let video_id: number | undefined;
  if (typeof search.variant_id === "string") {
    variant_id = search.provider as Schemas["MetadataProvider"];
  }
  if (typeof search.video_id === "number") {
    video_id = search.video_id;
  }
  if (video_id === undefined) {
    tracing.error({ video_id }, "Failed to parse video id");
    throw Error("failed to parse video id");
  }
  return { variant_id, video_id };
}

// Optional route data warms the cache without delaying navigation or failing the loader.
function prefetch<TData, TError, TKey extends QueryKey>(
  options: QueryExecuteOptions<TData, TError, TData, TData, TKey>,
) {
  void queryClient.query(options).catch(noop);
}

const movieOpts = (id: string, provider: Schemas["MetadataProvider"]) =>
  queryApi.queryOptions("get", "/api/movie/{id}", () => ({
    params: { query: { provider }, path: { id } },
  }));

const showOpts = (id: string, provider: Schemas["MetadataProvider"]) =>
  queryApi.queryOptions("get", "/api/show/{id}", () => ({
    params: { query: { provider }, path: { id } },
  }));

const seasonOpts = (
  id: string,
  season: number,
  provider: Schemas["MetadataProvider"],
) =>
  queryApi.queryOptions("get", "/api/show/{id}/{season}", () => ({
    params: { path: { id, season }, query: { provider } },
  }));

const episodeOpts = (
  id: string,
  season: number,
  episode: number,
  provider: Schemas["MetadataProvider"],
) =>
  queryApi.queryOptions("get", "/api/show/{id}/{season}/{episode}", () => ({
    params: { path: { id, season, episode }, query: { provider } },
  }));

const byContentOpts = (content_type: "movie" | "show", id: number) =>
  queryApi.queryOptions("get", "/api/video/by_content", () => ({
    params: { query: { content_type, id } },
  }));

const capabilitiesOpts = () =>
  queryApi.queryOptions("get", "/api/configuration/capabilities");

const allListsOpts = () => queryApi.queryOptions("get", "/api/lists");

const listOpts = (id: number) =>
  queryApi.queryOptions("get", "/api/lists/{id}", () => ({
    params: { path: { id } },
  }));

const listItemsOpts = (id: number) =>
  queryApi.queryOptions("get", "/api/lists/{id}/items", () => ({
    params: { path: { id } },
  }));

const searchContentOpts = (search: string) =>
  queryApi.queryOptions("get", "/api/search/content", () => ({
    params: { query: { search } },
  }));

function metaHead(title: string, description: string) {
  const fullTitle = title ? `${title} – Provod` : "Provod";
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
    ],
  };
}

const dashboardRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "dashboard",
  component: Dashboard,
  head: () => metaHead("Dashboard", "Live server activity."),
});

const moviesRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "movies",
  component: Movies,
  beforeLoad: () => ({
    crumbs: [{ label: "Movies", link: linkOptions({ to: "/movies" }) }],
  }),
  loader: () => {
    prefetch(
      queryApi.queryOptions("get", "/api/local_movies", () => ({
        params: {
          query: {
            search: DEFAULT_FILTER_STATE.titleFilter,
            actors: DEFAULT_FILTER_STATE.actorFilter,
          },
        },
      }))(),
    );
  },
  head: () => metaHead("Movies", "Browse your movie library."),
});

const detailPendingOptions = {
  pendingComponent: () => <DescriptionSkeleton direction="vertical" />,
  pendingMs: 120,
  pendingMinMs: 0,
};

const movieRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "movies/$id",
  component: Movie,
  ...detailPendingOptions,
  staticData: { backdrop: true },
  validateSearch: validateProviderParam,
  beforeLoad: ({ params, search }) => ({
    crumbs: [
      { label: "Movies", link: linkOptions({ to: "/movies" }) },
      {
        label: () => (
          <MovieTitleCrumb id={params.id} provider={search.provider} />
        ),
        link: linkOptions({ to: "/movies/$id", params, search }),
      },
    ],
  }),
  loaderDeps: ({ search }) => ({ provider: search.provider }),
  loader: async ({ params, deps }) => {
    // Blocking: head needs the title/plot
    const movie = await queryClient.query({
      ...movieOpts(params.id, deps.provider)(),
      staleTime: "static",
    });

    if (movie.provider === "local") {
      prefetch(byContentOpts("movie", +movie.provider_id)());
    }
    return { title: movie.title, description: movie.plot ?? "" };
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData ? loaderData.title : "Movie",
      loaderData?.description || "Watch this movie.",
    ),
});

const showsRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "shows",
  component: Shows,
  beforeLoad: () => ({
    crumbs: [{ label: "Shows", link: linkOptions({ to: "/shows" }) }],
  }),
  loader: () => {
    prefetch(
      queryApi.queryOptions("get", "/api/local_shows", () => ({
        params: {
          query: {
            search: DEFAULT_FILTER_STATE.titleFilter,
            actors: DEFAULT_FILTER_STATE.actorFilter,
          },
        },
      }))(),
    );
  },
  head: () => metaHead("Shows", "Browse your TV show library."),
});

const showRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "shows/$id",
  component: ShowPage,
  ...detailPendingOptions,
  staticData: { backdrop: true },
  validateSearch: validateSeasonParams,
  beforeLoad: ({ params, search }) => ({
    crumbs: [
      { label: "Shows", link: linkOptions({ to: "/shows" }) },
      {
        label: () => (
          <ShowTitleCrumb id={params.id} provider={search.provider} />
        ),
        link: linkOptions({ to: "/shows/$id", params, search }),
      },
    ],
  }),
  // Season is intentionally NOT a loader dep: making it one re-runs the loader on
  // every season switch, which re-suspends the match and remounts the whole page
  // (the season tabs included, breaking their slide animation, and resetting the
  // scroll position).
  loaderDeps: ({ search }) => ({
    provider: search.provider,
  }),
  loader: async ({ params, deps, location }) => {
    // Blocking: head needs the title/plot. The page reads the same cache entry.
    const show = await queryClient.query({
      ...showOpts(params.id, deps.provider)(),
      staleTime: "static",
    });
    prefetch(capabilitiesOpts()());
    const season = (location.search as SeasonParams).season;
    if (season !== undefined) {
      prefetch(seasonOpts(params.id, season, deps.provider)());
    }
    return { title: show.title, description: show.plot ?? "" };
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData ? loaderData.title : "Show",
      loaderData?.description || "Watch this show.",
    ),
});

const episodeRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "shows/$id/$season/$episode",
  component: Episode,
  staticData: { backdrop: true },
  validateSearch: validateProviderParam,
  beforeLoad: ({ params, search }) => ({
    crumbs: [
      { label: "Shows", link: linkOptions({ to: "/shows" }) },
      {
        label: () => (
          <ShowTitleCrumb id={params.id} provider={search.provider} />
        ),
        link: linkOptions({
          to: "/shows/$id",
          params: { id: params.id },
          search: { provider: search.provider },
        }),
      },
      {
        label: `Season ${params.season}`,
        link: linkOptions({
          to: "/shows/$id",
          params: { id: params.id },
          search: { provider: search.provider, season: +params.season },
        }),
      },
      {
        label: () => (
          <EpisodeTitleCrumb
            id={params.id}
            season={+params.season}
            episode={+params.episode}
            provider={search.provider}
          />
        ),
        link: linkOptions({
          to: "/shows/$id/$season/$episode",
          params,
          search,
        }),
      },
    ],
  }),
  loaderDeps: ({ search }) => ({ provider: search.provider }),
  loader: async ({ params, deps }) => {
    // Blocking: head needs the episode title/number
    const episode = await queryClient.query({
      ...episodeOpts(
        params.id,
        +params.season,
        +params.episode,
        deps.provider,
      )(),
      staleTime: "static",
    });
    prefetch(showOpts(params.id, deps.provider)());
    if (episode.provider === "local") {
      prefetch(byContentOpts("show", +episode.provider_id)());
    }
    return {
      title: episode.title,
      season: episode.season_number,
      number: episode.number,
      description: episode.plot ?? "",
    };
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData
        ? `${loaderData.title} (S${loaderData.season}E${loaderData.number})`
        : "Episode",
      loaderData?.description || "Watch this episode.",
    ),
});

const listsRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "lists",
  component: Lists,
  beforeLoad: () => ({
    crumbs: [{ label: "Lists", link: linkOptions({ to: "/lists" }) }],
  }),
  loader: () => {
    prefetch(allListsOpts()());
  },
  head: () =>
    metaHead("Lists", "Your watchlist, saved items, and custom lists."),
});

const listRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "lists/$id",
  component: ListDetails,
  beforeLoad: ({ params }) => ({
    crumbs: [
      { label: "Lists", link: linkOptions({ to: "/lists" }) },
      {
        label: () => <ListTitleCrumb id={+params.id} />,
        link: linkOptions({ to: "/lists/$id", params }),
      },
    ],
  }),
  loader: async ({ params }) => {
    // Blocking: head needs the list name
    const list = await queryClient.query({
      ...listOpts(+params.id)(),
      staleTime: "static",
    });
    prefetch(listItemsOpts(+params.id)());
    // Needed to tell system lists apart from custom ones
    prefetch(allListsOpts()());
    return { title: list.name, description: list.description ?? "" };
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData ? loaderData.title : "List",
      loaderData?.description || "List contents.",
    ),
});

const torrentRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "torrent",
  component: Torrent,
  head: () => metaHead("Torrents", "Active torrent downloads."),
});

const settingsRoute = createRoute({
  getParentRoute: () => pageRoute,
  id: "settings",
  component: () => (
    <SettingsProvider>
      <Outlet />
    </SettingsProvider>
  ),
  // Resolve the initial fields before the router scrolls to a directory anchor.
  // Sibling sections share the active configuration query.
  shouldReload: false,
  loader: async () => {
    const options = queryApi.queryOptions(
      "get",
      "/api/configuration",
      () => ({}),
    );
    await queryClient.query(options()).catch(noop);
  },
});

function settingsOptions<T extends Section>(section: T) {
  return {
    path: section.path as T["path"],
    beforeLoad: () => ({
      crumbs: [
        { label: "Settings", link: { to: sections.library.path } },
        { label: section.label, link: { to: section.path } },
      ],
    }),
    head: () => metaHead(section.label, section.description),
  };
}

function serverSettingsRoute<T extends ServerSection>(section: T) {
  return createRoute({
    getParentRoute: () => settingsRoute,
    ...settingsOptions(section),
    component: () => <ServerSettingsPage section={section} />,
  });
}

const resourcesSettingsRoute = createRoute({
  getParentRoute: () => pageRoute,
  ...settingsOptions(sections.resources),
  component: () => (
    <SettingsLayout section={sections.resources}>
      <ResourcesPage />
    </SettingsLayout>
  ),
  loader: () => {
    prefetch(queryApi.queryOptions("get", "/api/resources")());
  },
});

const appearanceSettingsRoute = createRoute({
  getParentRoute: () => pageRoute,
  ...settingsOptions(sections.appearance),
  component: () => (
    <SettingsLayout section={sections.appearance}>
      <ColorSettingsPage />
    </SettingsLayout>
  ),
});

const searchRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "search",
  component: SearchPage,
  validateSearch: validateSearchParams,
  loaderDeps: ({ search }) => ({ search: search.search }),
  loader: ({ deps }) => {
    if (deps.search) {
      prefetch(searchContentOpts(deps.search)());
    }
    return { search: deps.search };
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData?.search ? `Search: "${loaderData.search}"` : "Search",
      "Search movies and shows.",
    ),
});

const testRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "test",
  component: TestPage,
  head: () => metaHead("Test", "Test page."),
});

const historyRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "history",
  component: History,
  head: () => metaHead("History", "Your watch history."),
});

const logsRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "logs",
  component: TestPage,
  head: () => metaHead("Logs", "Server logs."),
});

const homeRoute = createRoute({
  getParentRoute: () => pageRoute,
  path: "/",
  component: Home,
  loader: () => {
    prefetch(queryApi.queryOptions("get", "/api/search/trending_shows")());
    prefetch(queryApi.queryOptions("get", "/api/search/trending_movies")());
    prefetch(queryApi.queryOptions("get", "/api/history/suggest/shows")());
    prefetch(queryApi.queryOptions("get", "/api/history/suggest/movies")());
  },
  head: () =>
    metaHead("", "Continue watching and discover new movies and shows."),
});

const watchShow = createRoute({
  getParentRoute: () => watchRoute,
  path: "shows/$id/$season/$episode/watch",
  component: WatchShow,
  validateSearch: validateWatchParams,
  loader: {
    staleReloadMode: "blocking",
    handler: async ({ params }) => {
      const { id } = params;
      const season = +params.season;
      const number = +params.episode;
      const episodeAndVideos = queryClient
        .query(episodeOpts(id, season, number, "local")())
        .then(async (episode) => ({
          episode,
          videos: await queryClient.query(
            byContentOpts("show", +episode.provider_id)(),
          ),
        }));
      const [{ episode, videos }, show, seasonData] = await Promise.all([
        episodeAndVideos,
        queryClient
          .query({ ...showOpts(id, "local")(), retry: false })
          .catch(() => undefined),
        queryClient
          .query({ ...seasonOpts(id, season, "local")(), retry: false })
          .catch(() => undefined),
      ]);
      const nextEpisode = seasonData?.episodes.find(
        (candidate) => candidate.number === number + 1,
      );
      return { episode, videos, show, nextEpisode };
    },
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData
        ? `Watch ${loaderData.episode.title} (S${loaderData.episode.season_number}E${loaderData.episode.number})`
        : "Watch",
      loaderData ? `Now playing ${loaderData.episode.title}.` : "Now playing",
    ),
});

const watchMovie = createRoute({
  getParentRoute: () => watchRoute,
  path: "movies/$id/watch",
  component: WatchMovie,
  validateSearch: validateWatchParams,
  loader: {
    staleReloadMode: "blocking",
    handler: async ({ params }) => {
      const [movie, videos] = await Promise.all([
        queryClient.query(movieOpts(params.id, "local")()),
        queryClient.query(byContentOpts("movie", +params.id)()),
      ]);
      return { movie, videos };
    },
  },
  head: ({ loaderData }) =>
    metaHead(
      loaderData ? `Watch ${loaderData.movie.title}` : "Watch",
      loaderData ? `Now playing ${loaderData.movie.title}.` : "Now playing",
    ),
});

export const routeTree = rootRoute.addChildren([
  pageRoute.addChildren([
    homeRoute,
    moviesRoute.addChildren([movieRoute]),
    showsRoute.addChildren([showRoute.addChildren([episodeRoute])]),
    listsRoute.addChildren([listRoute]),

    torrentRoute,
    searchRoute,
    dashboardRoute,
    historyRoute,
    logsRoute,
    testRoute,

    settingsRoute.addChildren([
      serverSettingsRoute(sections.library),
      serverSettingsRoute(sections.metadata),
      serverSettingsRoute(sections.processing),
      serverSettingsRoute(sections.network),
      serverSettingsRoute(sections.system),
    ]),
    appearanceSettingsRoute,
    resourcesSettingsRoute,
  ]),

  watchRoute.addChildren([watchMovie, watchShow]),
]);
