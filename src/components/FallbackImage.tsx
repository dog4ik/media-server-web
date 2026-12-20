import clsx from "clsx";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { Skeleton } from "@/ui/skeleton";

type Props = {
  srcList: (string | undefined)[];
  class?: string;
  height?: number;
  width?: number;
  alt: string;
  fluid?: boolean;
};

// Prevent flicker when the image component remounts with the cached image
const GlobalImageCache: Set<string> = new Set();

const PLACEHOLDER_IMAGE = "/no-photo.png";

export default function FallbackImage(props: Props) {
  let sources = createMemo<string[]>(
    () => [...props.srcList, PLACEHOLDER_IMAGE].filter(Boolean) as string[],
  );
  const [currentImage, setCurrentImage] = createSignal<string>();
  const [loading, setLoading] = createSignal(true);
  createEffect(sources, (urls) => {
    let active = true;
    const cached = urls.find((url) => GlobalImageCache.has(url));
    setCurrentImage(cached);
    setLoading(!cached);
    async function load() {
      for (const url of urls) {
        if (url === cached) return;
        const image = new Image();
        const loaded = await new Promise<boolean>((resolve) => {
          image.onload = () => resolve(true);
          image.onerror = () => resolve(false);
          image.src = url;
        });
        if (!active) return;
        if (loaded) {
          GlobalImageCache.add(url);
          setCurrentImage(url);
          setLoading(false);
          return;
        }
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  });

  let sizeStyle = () =>
    !props.fluid && (props.height !== undefined || props.width !== undefined)
      ? { height: `${props.height}px`, width: `${props.width}px` }
      : undefined;

  // Solid control flow returns a function, which tanstack/solid-router `Link` mistakes
  // for a render prop.
  // Dev builds hide this behind the solid-refresh HMR memo.
  return (
    <div class="contents">
      <Show
        when={!loading() && currentImage()}
        fallback={
          <Skeleton
            class={clsx(
              (props.fluid || sizeStyle() === undefined) && "h-full w-full",
            )}
            style={sizeStyle()}
          />
        }
      >
        {(_) => (
          <img
            src={currentImage()}
            height={props.height}
            width={props.width}
            alt={props.alt}
            class={clsx(props.class, props.fluid && "size-full object-cover")}
            style={sizeStyle()}
          />
        )}
      </Show>
    </div>
  );
}
