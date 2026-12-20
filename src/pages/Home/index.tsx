import { Errored, For, Loading, Repeat } from "solid-js";
import { ShowCard, ShowCardSkeleton } from "@/components/Cards/ShowCard";
import { ElementsGrid } from "@/components/ElementsGrid";
import { ApplicationErrorBoundary, ErrorComponent } from "@/components/Error";
import { extendMovie } from "@/utils/library";
import { queryApi } from "@/utils/queryApi";
import { MovieCard } from "../../components/Cards/MovieCard";
import { ContinueWatchingSection } from "./ContinueWatching";

function TrendingShows() {
  let trendingShows = queryApi.useQuery("get", "/api/search/trending_shows");
  return (
    <>
      <p class="my-8 text-3xl">Trending shows</p>
      <ApplicationErrorBoundary
        fallback={(err, reset) => (
          <ErrorComponent
            err={err()}
            context="Failed to fetch treding shows"
            reset={() => {
              trendingShows.refetch();
              reset();
            }}
          />
        )}
      >
        <Loading
          fallback={
            <ElementsGrid elementSize={200}>
              <Repeat count={20}>{(_) => <ShowCardSkeleton />}</Repeat>
            </ElementsGrid>
          }
        >
          <ElementsGrid elementSize={200}>
            <For each={trendingShows.data}>
              {(show) => <ShowCard show={show} />}
            </For>
          </ElementsGrid>
        </Loading>
      </ApplicationErrorBoundary>
    </>
  );
}

function TrendingMovies() {
  let trendingMovies = queryApi.useQuery(
    "get",
    "/api/search/trending_movies",
    () => ({}),
    () => ({
      select: (v) => v.map(extendMovie),
    }),
  );

  return (
    <>
      <p class="my-8 text-3xl">Trending movies</p>
      <Errored
        fallback={(err, reset) => (
          <ErrorComponent
            err={err()}
            context="trending movies"
            reset={() => {
              reset();
              trendingMovies.refetch();
            }}
          />
        )}
      >
        <Loading
          fallback={
            <ElementsGrid elementSize={200}>
              <Repeat count={20}>{(_) => <ShowCardSkeleton />}</Repeat>
            </ElementsGrid>
          }
        >
          <ElementsGrid elementSize={200}>
            <For each={trendingMovies.data}>
              {(movie) => (
                <MovieCard
                  movie={movie}
                  onMarkWatched={() => trendingMovies.refetch()}
                />
              )}
            </For>
          </ElementsGrid>
        </Loading>
      </Errored>
    </>
  );
}

export default function Home() {
  return (
    <Errored
      fallback={(err, reset) => <ErrorComponent err={err()} reset={reset} />}
    >
      <div class="p-2">
        <ContinueWatchingSection />
        <TrendingShows />
        <TrendingMovies />
      </div>
    </Errored>
  );
}
