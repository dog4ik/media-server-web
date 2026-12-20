import { useRouterState } from "@tanstack/solid-router";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  latest,
  onCleanup,
  type ParentProps,
  Show,
} from "solid-js";
import { useRequiredContext } from "@/lib/context";
import tracing from "@/utils/tracing";

type BackdropContextType = ReturnType<typeof createBackdropContext>;

export const BackdropContext = createContext<BackdropContextType>();

export const useBackdropContext = () =>
  useRequiredContext(BackdropContext, "BackdropContext");

function createBackdropContext() {
  let routerState = useRouterState();

  let [backdropSrcList, setBackdropSrcList] = createSignal<
    readonly (string | undefined)[]
  >([]);
  let [hover, setHover] = createSignal(false);

  function loadImage(url: string) {
    let { resolve, reject, promise } =
      Promise.withResolvers<HTMLImageElement>();
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = (_) => {
      tracing.warn("Failed to load image");
      reject();
    };
    img.onabort = () => {
      reject();
    };
    img.src = url;
    return promise;
  }

  async function loadImages(sources: readonly (string | undefined)[]) {
    for (const source of sources.filter((source) => source !== undefined)) {
      const img = await loadImage(source).catch(() => undefined);
      if (img) {
        return img;
      }
    }
    return undefined;
  }

  function changeBackdrop(url: readonly (string | undefined)[]) {
    tracing.trace({ url }, "Changing backdrop source list");
    setBackdropSrcList(url);
  }

  function removeBackdrop() {
    changeBackdrop([]);
  }

  createEffect(
    () => routerState().matches.some((match) => match.staticData.backdrop),
    (active) => {
      if (!active) removeBackdrop();
    },
  );

  const image = createMemo(() => {
    const sources = backdropSrcList();
    return sources.length
      ? loadImages(sources).then((image) => ({ sources, image }))
      : undefined;
  });
  const backdrop = () => {
    const result = latest(image);
    return result?.sources === backdropSrcList() ? result.image : undefined;
  };

  return [
    { hover, backdrop },
    { changeBackdrop, removeBackdrop, setHover },
  ] as const;
}

export default function BackdropProvider(props: ParentProps) {
  let context = createBackdropContext();
  return (
    <BackdropContext value={context}>
      <Show
        when={context[0].hover()}
        fallback={
          <style>
            {`
.hover-hide {
  opacity: 1;
  transition: opacity 0.3s ease, visibility 0s linear 0.3s;
}
          `}
          </style>
        }
      >
        <style>
          {`
.hover-hide {
  opacity: 0;
  transition: opacity 0.3s ease, visibility 0s linear 0.3s;
}
        `}
        </style>
      </Show>
      {props.children}
    </BackdropContext>
  );
}

export function HoverArea() {
  let [{ backdrop }, { setHover }] = useBackdropContext();
  onCleanup(() => setHover(false));

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: purely decorative backdrop preview, hover only toggles a visual effect
    // biome-ignore lint/a11y/useKeyWithMouseEvents: purely decorative backdrop preview, hover only toggles a visual effect
    <div
      onMouseOver={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      class="h-32 w-40 overflow-hidden rounded-2xl border-2 border-dashed border-white duration-0"
    >
      <div style={{ "clip-path": "inset(0px)" }} class="size-full">
        <Show when={backdrop()}>
          {(backdrop) => {
            return (
              <img
                class="fixed top-0 left-0 size-full object-cover"
                alt=""
                height={window.innerHeight}
                width={window.innerWidth}
                src={backdrop().src}
              />
            );
          }}
        </Show>
      </div>
    </div>
  );
}
