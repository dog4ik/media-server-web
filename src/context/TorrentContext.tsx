import {
  createContext,
  createMemo,
  createSignal,
  createStore,
  type ParentProps,
  type StoreSetter,
} from "solid-js";
import {
  TORRENT_TABLE_COLUMNS,
  torrentFeatures,
} from "@/components/Torrent/TorrentTable";
import { BitField } from "@/lib/bitfield";
import { useRequiredContext } from "@/lib/context";
import {
  type ColumnFiltersState,
  type ColumnVisibilityState,
  createTable,
  type ExpandedState,
  type RowSelectionState,
  type SortingState,
} from "@/lib/solidTable";
import { hexHash } from "@/utils/formats";
import { PersistentTableState } from "@/utils/persistent_table_state";
import { type Schemas, server } from "@/utils/serverApi";
import type { ServerConnection } from "@/utils/serverStatus";
import tracing from "@/utils/tracing";

type TorrentContextType = ReturnType<typeof createTorrentContext>;

export const TorrentContext = createContext<TorrentContextType>();

export const useTorrentContext = () =>
  useRequiredContext(TorrentContext, "TorrentContext");

export type FilterType = Schemas["DownloadState"]["type"] | "all";

function createTorrentContext(sessionState: () => TorrentStateManager) {
  tracing.debug("Creating torrent context");
  function torrentState(hash: string) {
    let torrent = sessionState().session.torrents[hash];
    if (torrent) {
      return torrent;
    }
  }

  function sessionStats() {
    return sessionState().session.session_stats;
  }

  let persistentVisibility = new PersistentTableState("torrent");
  let data = createMemo(() => Object.values(sessionState().session.torrents));
  const [rowSelection, setRowSelection] = createSignal<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] =
    createSignal<ColumnVisibilityState>(
      persistentVisibility.loadVisibilityState() ?? {},
    );

  const [columnFilters, setColumnFilters] = createSignal<ColumnFiltersState>(
    [],
  );
  const [expanded, setExpanded] = createSignal<ExpandedState>({});
  const [sorting, setSorting] = createSignal<SortingState>([]);
  let table = createTable({
    features: torrentFeatures,
    get data() {
      return data();
    },
    columns: TORRENT_TABLE_COLUMNS,
    getRowId: (torrent) => torrent.info_hash,
    getRowCanExpand: () => true,
    state: {
      get sorting() {
        return sorting();
      },
      get columnVisibility() {
        return columnVisibility();
      },
      get rowSelection() {
        return rowSelection();
      },
      get columnFilters() {
        return columnFilters();
      },
      get expanded() {
        return expanded();
      },
    },
    enableRowSelection: true,
    enableMultiSort: false,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: (update) => {
      const next =
        typeof update === "function" ? update(columnVisibility()) : update;
      setColumnVisibility(next);
      persistentVisibility.saveVisibilityState(next);
    },
    onExpandedChange: setExpanded,
    autoResetExpanded: false,
  });

  function expandedTorrent() {
    const hash = Object.keys(expanded()).at(0);
    return hash === undefined ? undefined : torrentState(hash);
  }

  function batchAction(action: Schemas["Action"], hashes: string[]) {
    server.POST("/api/torrent/batch_action", { body: { action, hashes } });
  }

  return {
    torrentState,
    sessionStats,
    expandedTorrent,
    table,
    batchAction,
  } as const;
}

type ContextProps = {
  sessionState: TorrentStateManager;
} & ParentProps;

export function TorrentProvider(props: ContextProps) {
  const context = createTorrentContext(() => props.sessionState);

  return <TorrentContext value={context}>{props.children}</TorrentContext>;
}

export type ExtendedTorrentState = Omit<
  Schemas["TorrentState"],
  "downloaded_pieces"
> & {
  downloaded_pieces: BitField;
};

function extendTorrentState(
  torrent: Schemas["TorrentState"],
): ExtendedTorrentState {
  return {
    ...torrent,
    downloaded_pieces: BitField.fromBase64(torrent.downloaded_pieces),
  };
}

type ManagerStateType = Omit<Schemas["SessionState"], "torrents"> & {
  torrents: Record<string, ExtendedTorrentState>;
};

export class TorrentStateManager {
  session: ManagerStateType;
  private setSession: StoreSetter<ManagerStateType>;
  constructor({ session_stats, torrents }: Schemas["SessionState"]) {
    tracing.debug("State manager constructor start");
    let [session, setSession] = createStore<ManagerStateType>(
      TorrentStateManager.intoManagerState({ session_stats, torrents }),
    );

    this.session = session;
    this.setSession = setSession;

    tracing.debug("State manager made session context");
  }

  static intoManagerState({
    session_stats,
    torrents,
  }: Schemas["SessionState"]): ManagerStateType {
    return {
      session_stats,
      torrents: torrents.reduce(
        (acc, n) => {
          acc[n.info_hash] = extendTorrentState(n);
          return acc;
        },
        {} as Record<string, ExtendedTorrentState>,
      ),
    };
  }

  setTorrentHandler(serverConnection: ServerConnection) {
    serverConnection.setTorrentHandler(this.torrentProgressHandler.bind(this));
  }

  private torrentProgressHandler(
    progress: Schemas["Progress"] | Schemas["SessionState"],
  ) {
    if ("session_stats" in progress) {
      this.setSession(() => TorrentStateManager.intoManagerState(progress));
      return;
    }
    if (progress.session_update) {
      this.applySessionUpdate(progress.session_update);
    }
    this.setSession((draft) => {
      const map = draft.torrents;
      TorrentStateManager.applySessionEvents(map, progress.session_events);
      TorrentStateManager.applyTorrentEvents(map, progress.changed_torrents);
    });
  }

  private static applySessionEvents(
    torrentMap: Record<string, ExtendedTorrentState>,
    events: Schemas["SessionEvent"][],
  ) {
    for (const event of events) {
      if (event.kind === "torrentadd") {
        torrentMap[event.state.info_hash] = extendTorrentState(event.state);
      } else if (event.kind === "torrentremove") {
        delete torrentMap[event.info_hash];
      }
    }
  }

  private static applyTorrentEvents(
    torrentMap: Record<string, ExtendedTorrentState>,
    changedTorrents: Schemas["TorrentUpdate"][],
  ) {
    for (const torrentUpdate of changedTorrents) {
      let hexInfoHash = hexHash(torrentUpdate.info_hash);
      let torrent = torrentMap[hexInfoHash];
      let torrentHandler = new TorrentProgressHandler(torrent);
      torrent.upload_speed = torrentUpdate.upload_speed;
      torrent.download_speed = torrentUpdate.download_speed;
      torrent.state = torrentUpdate.state;
      torrent.percent =
        (torrentUpdate.total_downloaded / torrent.total_size) * 100;
      for (const event of torrentUpdate.events) {
        if (event.event_kind === "tracker") {
          torrentHandler.applyTrackerUpdate(event);
          continue;
        }
        if (event.event_kind === "peer") {
          torrentHandler.applyPeerUpdate(event);
          continue;
        }
        if (event.event_kind === "storagepiece") {
          torrentHandler.applyPieceUpdate(event);
          continue;
        }
        if (event.event_kind === "storagefile") {
          torrentHandler.applyFileUpdate(event);
        }
      }
    }
  }

  private applySessionUpdate(update: Schemas["SessionUpdate"]) {
    this.setSession((draft) => {
      draft.session_stats.connected_peers = update.connected_peers;
    });
    this.setSession((draft) => {
      draft.session_stats.download_speed = update.download_speed;
    });
    this.setSession((draft) => {
      draft.session_stats.upload_speed = update.upload_speed;
    });
  }
}

class TorrentProgressHandler {
  constructor(private torrent: ExtendedTorrentState) {}

  applyTrackerUpdate({ tracker_event, url }: Schemas["TrackerEvent"]) {
    let trackerIdx = this.torrent.trackers.findIndex((t) => t.url === url);
    if (trackerIdx === -1) {
      return tracing.warn({ url }, `Event for unhandled tracker`);
    }
    let tracker = this.torrent.trackers[trackerIdx];
    if (tracker_event.kind === "reannounce") {
      tracing.trace(
        { url },
        `Received reannounce event with new interval: ${tracker_event.interval} ms`,
      );
      tracker.status = "working";
      tracker.announce_interval = tracker_event.interval;
    }
  }

  applyPeerUpdate({ peer_event, ip }: Schemas["PeerEvent"]) {
    if (peer_event.kind === "connect") {
      return this.torrent.peers.push(peer_event.state);
    }

    let peerIdx = this.torrent.peers.findIndex((p) => p.addr === ip);
    if (peerIdx === -1) {
      return tracing.error({ ip }, `Event for unhandled peer`);
    }

    if (peer_event.kind === "disconnect") {
      this.torrent.peers.splice(peerIdx, 1);
    }

    let peer = this.torrent.peers[peerIdx];
    if (peer_event.kind === "statupdate") {
      tracing.trace({ ip }, `Received stats update for peer`);
      peer.downloaded = peer_event.downloaded;
      peer.download_speed = peer_event.download_speed;
      peer.uploaded = peer_event.uploaded;
      peer.upload_speed = peer_event.upload_speed;
      peer.in_status.choked = peer_event.in_choked;
      peer.in_status.interested = peer_event.in_interested;
      peer.out_status.choked = peer_event.out_choked;
      peer.out_status.interested = peer_event.out_interested;
    }
  }

  applyPieceUpdate({ piece, piece_event }: Schemas["StoragePieceEvent"]) {
    if (piece_event.kind === "finished") {
      this.torrent.downloaded_pieces.set(piece);
    }
  }

  applyFileUpdate({ idx, file_event }: Schemas["StorageFileEvent"]) {
    if (file_event.kind === "prioritychange") {
      tracing.trace(
        { priority: file_event.priority, file_idx: idx },
        `Priority change event`,
      );
      this.torrent.files[idx].priority = file_event.priority;
    }
  }
}
