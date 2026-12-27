import { useRouter } from "@tanstack/solid-router";
import {
  createEffect,
  createMemo,
  createSignal,
  Errored,
  onSettled,
  type ParentProps,
  Show,
} from "solid-js";
import { ErrorComponent } from "../components/Error";
import NavBar from "../components/NavBar";
import SideBar from "../components/SideBar";
import {
  SettingsNav,
  useSettingsNavigation,
} from "../components/SideBar/SettingsNav";
import Version from "../components/SideBar/Version";
import { useBackdropContext } from "../context/BackdropContext";

const NAVBAR_SCROLL_RANGE = 300;

export default function PageLayout(props: ParentProps) {
  let [scrollProgress, setScrollProgress] = createSignal(0);
  let router = useRouter();
  const navigation = useSettingsNavigation();
  const inSettings = createMemo(() => !!navigation().section);
  let sidebar!: HTMLElement;
  createEffect(
    inSettings,
    (settings) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let offset = -6;
      if (settings) offset = 6;
      const animation = sidebar.animate(
        [
          { opacity: 0, transform: `translateX(${offset}px)` },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: 150, easing: "ease-out" },
      );
      return () => animation.cancel();
    },
    { defer: true },
  );

  let updateProgress = () =>
    setScrollProgress(Math.min(window.scrollY / NAVBAR_SCROLL_RANGE, 1));

  onSettled(() => {
    window.addEventListener("scroll", updateProgress, { passive: true });
    let unsubRendered = router.subscribe("onRendered", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      unsubRendered();
    };
  });

  return (
    <div class="min-h-dvh">
      <BackdropFilling />
      <aside
        ref={(el) => {
          sidebar = el;
        }}
        class={[
          "fixed bottom-0 left-0 hidden md:flex",
          {
            "top-0 w-18 items-center": !inSettings(),
            "top-navbar border-sidebar-border w-55 flex-col justify-between overflow-y-auto border-r":
              inSettings(),
          },
        ]}
      >
        <Show when={navigation().section} fallback={<SideBar />}>
          {(section) => (
            <>
              <SettingsNav section={section()} back={navigation().back} />
              <div class="flex flex-col gap-1 px-6 py-5">
                <Version />
              </div>
            </>
          )}
        </Show>
      </aside>
      <div class="sticky top-0 z-30">
        <NavBar scrollProgress={scrollProgress()} />
      </div>
      <div class={{ "md:pl-32": !inSettings(), "md:pl-55": inSettings() }}>
        <main class="mx-4 my-3 flex flex-col sm:mx-5">
          <Errored
            fallback={(err, reset) => <PageError err={err()} reset={reset} />}
          >
            {props.children}
          </Errored>
        </main>
      </div>
    </div>
  );
}

function PageError(props: { err: any; reset: () => void }) {
  let router = useRouter();
  // Solid's Errored never resets itself. Mirror what TanStack's own
  // CatchBoundary does and clear the error once a navigation resolves, otherwise
  // the boundary would keep showing this page's error on every later route.
  onSettled(() => router.subscribe("onResolved", props.reset));
  return <ErrorComponent err={props.err} reset={props.reset} />;
}

function BackdropFilling() {
  let [{ backdrop }] = useBackdropContext();

  // The image element stays mounted and we only animate its opacity, so the
  // backdrop both fades in (when a new image finishes loading) and fades out
  // (when we leave a content page) instead of popping in/out.
  let visible = () => !!backdrop();

  // Keep the last loaded src painted through the fade-out so there's something to
  // fade. It's only swapped once the next image has fully loaded, so a backdrop
  // that's still loading never shows the previous page's image.
  const shownSrc = createMemo<string | undefined>(
    (previous) => backdrop()?.src ?? previous,
  );

  return (
    <div class="fixed inset-0 -z-10 size-full">
      <img
        src={shownSrc()}
        alt=""
        class={[
          "h-full w-full object-cover transition-opacity duration-300",
          { "opacity-100": visible(), "opacity-0": !visible() },
        ]}
      />
      <div class="hover-hide bg-background/90 fixed inset-0" />
    </div>
  );
}
