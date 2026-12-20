import { useQuery } from "@tanstack/solid-query";
import { Errored, Loading, onCleanup, Show } from "solid-js";
import { errorBoundaryFallback } from "@/components/Error";
import {
  BitTorrentClient,
  BittorrentClientSkeleton,
} from "@/components/Torrent";
import { useServerStatus } from "@/context/ServerStatusContext";
import { TorrentProvider, TorrentStateManager } from "@/context/TorrentContext";

export default function Torrent() {
  let [{ serverStatus }] = useServerStatus();

  onCleanup(() => serverStatus.unsubscribeTorrents());

  let torrentState = useQuery(() => ({
    queryFn: async ({ signal }) => {
      let sessionState = await serverStatus.subscribeTorrents(signal);
      signal.throwIfAborted();
      let manager = new TorrentStateManager(sessionState);
      manager.setTorrentHandler(serverStatus);
      return manager;
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryKey: ["torrent_state"],
    retry: false,
    gcTime: 0,
  }));

  return (
    <Errored
      fallback={errorBoundaryFallback("Failed to load bittorrent client")}
    >
      <Loading fallback={<BittorrentClientSkeleton />}>
        <Show when={torrentState.data} keyed>
          {(state) => (
            <TorrentProvider sessionState={state}>
              <BitTorrentClient />
            </TorrentProvider>
          )}
        </Show>
      </Loading>
    </Errored>
  );
}
