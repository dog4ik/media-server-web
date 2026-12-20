import type Hls from "hls.js";
import {
  createContext,
  createStore,
  type ParentProps,
  useContext,
} from "solid-js";
import type { Schemas } from "@/utils/serverApi";
import tracing from "@/utils/tracing";

type WatchSessionContextType = ReturnType<typeof createWatchSessionContext>;

export const WatchSessionContext = createContext<WatchSessionContextType>();

export const useWatchSession = () => {
  let context = useContext(WatchSessionContext);
  if (!context) {
    let m = "Watch session context is not available";
    tracing.error(m);
    throw new Error(m);
  }
  return context;
};

type WatchSession = {
  video?: HTMLVideoElement;
  hls?: Hls;
};

function createWatchSessionContext() {
  const [store, _setStore] = createStore<WatchSession>({
    hls: undefined,
    video: undefined,
  });

  async function createSession(
    _video: HTMLVideoElement,
    _audioTrack: Schemas["DetailedAudioTrack"],
    _videoTrack: Schemas["DetailedVideoTrack"],
  ) {}

  async function destroySession() {}

  return [
    {
      tracks: store,
    },
    { createSession, destroySession },
  ] as const;
}

type Props = {} & ParentProps;

export default function WatchSessionProvider(props: Props) {
  let context = () => createWatchSessionContext();
  return (
    <WatchSessionContext value={context()}>
      {props.children}
    </WatchSessionContext>
  );
}
