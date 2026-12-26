import Download from "@lucide/solid/icons/download";
import Search from "@lucide/solid/icons/search";
import { getRouteApi } from "@tanstack/solid-router";
import {
  createEffect,
  createMemo,
  createSignal,
  Loading,
  Match,
  Show,
  Switch,
} from "solid-js";
import { ActorSection } from "@/components/Cast/ActorSection";
import { Description, DescriptionSkeleton } from "@/components/Description";
import { ListActions } from "@/components/Description/ListActions";
import { ExternalLocalIdButtons } from "@/components/ExternalLocalIdButtons";
import { SuspenseLoader } from "@/components/Loader";
import DownloadTorrentModal from "@/components/modals/TorrentDownload";
import { SeasonTabs } from "@/components/SeasonTabs";
import Icon from "@/components/ui/Icon";
import { HoverArea, useBackdropContext } from "@/context/BackdropContext";
import { showListItems } from "@/lib/lists";
import * as torrentQuery from "@/lib/torrentQuery";
import { extendShow, posterList } from "@/utils/library";
import { queryApi } from "@/utils/queryApi";
import { fullUrl, server } from "@/utils/serverApi";
import Season from "./Season";

export default function ShowPage() {
  let route = getRouteApi("/page/shows/$id");
  let params = route.useParams();
  let search = route.useSearch();

  let show = queryApi.useQuery(
    "get",
    "/api/show/{id}",
    () => ({
      params: {
        query: { provider: search().provider },
        path: { id: params().id },
      },
    }),
    () => ({ select: extendShow }),
  );

  let [downloadModal, setDownloadModal] = createSignal(false);

  let seasonNumber = createMemo(
    () => search().season ?? show.latest()?.seasons?.at(0),
  );

  let capabilities = queryApi.useQuery(
    "get",
    "/api/configuration/capabilities",
  );

  const [, { changeBackdrop }] = useBackdropContext();
  createEffect(() => {
    const data = show.latest();
    if (!data) return [];
    const localImage =
      data.provider === "local"
        ? fullUrl("/api/show/{id}/backdrop", {
            path: { id: +data.provider_id },
          })
        : undefined;
    return [localImage, data.backdrop ?? undefined];
  }, changeBackdrop);

  async function detectIntros() {
    const season = seasonNumber();
    if (show.data?.provider === "local" && season !== undefined) {
      await server.POST("/api/show/{id}/{season}/detect_intros", {
        params: {
          path: { season, id: +show.data.provider_id },
        },
      });
    }
  }

  return (
    <Loading>
      <Switch>
        <Match when={show.isLoading}>
          <DescriptionSkeleton direction="vertical" />
        </Match>
        <Match when={show.latest()}>
          {(show) => (
            <>
              <Loading>
                <DownloadTorrentModal
                  open={downloadModal()}
                  onClose={() => setDownloadModal(false)}
                  queries={(provider) =>
                    torrentQuery.titleQueries(provider, show())
                  }
                  content_type="show"
                />
              </Loading>
              <div class="grid grid-cols-1 items-center gap-2 md:grid-cols-4">
                <div class="hover-hide md:col-span-3">
                  <Description
                    title={show().title}
                    posterList={posterList(show())}
                    plot={show().plot}
                    imageDirection="vertical"
                    releaseDate={show().release_date ?? undefined}
                    genres={show().genres ?? undefined}
                  >
                    <div class="flex items-center gap-2">
                      <Icon
                        tooltip="Download"
                        onClick={() => setDownloadModal(true)}
                      >
                        <Download size="1em" />
                      </Icon>
                      <Show when={show().provider === "local"}>
                        <Loading>
                          <Icon
                            tooltip={
                              capabilities.data?.chromaprint_enabled
                                ? `Detect intros for season ${seasonNumber()}`
                                : "Intro detection is not supported by local ffmpeg build"
                            }
                            disabled={!capabilities.data?.chromaprint_enabled}
                            onClick={() => detectIntros()}
                          >
                            <Search size="1em" />
                          </Icon>
                        </Loading>
                      </Show>
                      <ListActions
                        items={() => showListItems(show())}
                        memberships={show().local?.lists}
                        metadataId={show().local?.metadata_id}
                      />
                      <ExternalLocalIdButtons
                        contentType="show"
                        current_provider={search().provider}
                        season={seasonNumber()}
                        ids={show().external_ids || []}
                        id={params().id}
                      />
                    </div>
                  </Description>
                </div>
                <div class="z-20 hidden md:col-span-1 md:block">
                  <HoverArea />
                </div>
              </div>
            </>
          )}
        </Match>
      </Switch>
      <div class="hover-hide">
        <Show when={show.latest()?.seasons}>
          {(seasons) => <SeasonTabs tabs={seasons()} />}
        </Show>
        <SuspenseLoader name={`"Season ${seasonNumber()}`}>
          <Show when={seasonNumber()}>
            {(season) => (
              <Season
                season={season()}
                localShowId={show.data?.local?.id}
                torrentQueries={(provider) =>
                  torrentQuery.seasonQueries(provider, show.latest()!, season())
                }
                showId={params().id}
                canDetectIntros={true}
              />
            )}
          </Show>
        </SuspenseLoader>
        <Loading>
          <Show when={show.data?.cast?.length ? show.data?.cast : undefined}>
            {(cast) => <ActorSection actors={cast()} />}
          </Show>
        </Loading>
      </div>
    </Loading>
  );
}
