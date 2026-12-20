import OctagonAlert from "@lucide/solid/icons/octagon-exclamation-point";
import RefreshCw from "@lucide/solid/icons/refresh-cw";
import Search from "@lucide/solid/icons/search";
import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import WifiOff from "@lucide/solid/icons/wifi-off";
import type { ComponentProps, JSX } from "@solidjs/web";
import {
  Errored,
  onCleanup,
  type ParentProps,
  Show,
  useContext,
} from "solid-js";
import { ServerStatusContext } from "@/context/ServerStatusContext";
import { Button } from "@/ui/button";
import {
  BadRequestError,
  BaseError,
  InternalServerError,
  NotFoundError,
  UnavailableError,
} from "@/utils/errors";
import { MEDIA_SERVER_URL } from "@/utils/serverApi";

/**
 * Centers the error panel inside whatever content area it is rendered in.
 * It claims a comfortable chunk of vertical space so the panel never feels
 * cramped, while leaving the surrounding layout (sidebar, navbar, page title)
 * untouched.
 */
function ErrorLayout(props: ParentProps) {
  return (
    <div class="flex min-h-[60vh] w-full items-center justify-center p-4">
      {props.children}
    </div>
  );
}

type Accent = "destructive" | "muted";

type PanelProps = {
  title: string;
  message?: JSX.Element;
  icon: JSX.Element;
  accent?: Accent;
  retry?: () => void;
};

function ErrorPanel(props: PanelProps) {
  let accent = () => props.accent ?? "destructive";
  return (
    <div class="bg-card/70 border-border/60 flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border p-8 text-center shadow-xl backdrop-blur-md">
      <div
        class={[
          "flex size-16 items-center justify-center rounded-full",
          {
            "bg-destructive/10 text-destructive": accent() === "destructive",
            "bg-muted text-muted-foreground": accent() === "muted",
          },
        ]}
      >
        {props.icon}
      </div>
      <div class="space-y-1.5">
        <h2 class="text-xl font-semibold">{props.title}</h2>
        <Show when={props.message}>
          <p class="text-muted-foreground text-sm leading-relaxed wrap-break-word">
            {props.message}
          </p>
        </Show>
      </div>
      <Show when={props.retry}>
        {(retry) => (
          <Button onClick={retry()} class="gap-2">
            <RefreshCw size="1em" />
            Try again
          </Button>
        )}
      </Show>
    </div>
  );
}

function ServerUnavailable(props: { reset: () => void }) {
  // When the connection comes back, automatically retry instead of forcing
  // the user to click. `useServerStatus` may be undefined if the panel is
  // rendered outside the provider (e.g. the root error fallback), so guard it.
  let status = useContext(ServerStatusContext);
  if (status) {
    let [, { addWakeSubscriber, removeWakeSubscriber }] = status;
    let id = addWakeSubscriber(props.reset);
    onCleanup(() => removeWakeSubscriber(id));
  }

  return (
    <ErrorPanel
      accent="muted"
      icon={<WifiOff size={32} />}
      title="Server is not available"
      message={
        <>
          Make sure it's on and reachable at{" "}
          <a class="text-foreground hover:underline" href={MEDIA_SERVER_URL}>
            {MEDIA_SERVER_URL}
          </a>
        </>
      }
      retry={() => window.location.reload()}
    />
  );
}

type Props = {
  err: unknown;
  reset: () => void;
  context?: string;
};

export function ApplicationErrorBoundary(
  props: ComponentProps<typeof Errored>,
) {
  return (
    <Errored
      fallback={(err, reset) => {
        const failure = err();
        if (
          !(failure instanceof BaseError) ||
          failure instanceof UnavailableError
        ) {
          throw failure;
        }
        if (typeof props.fallback === "function") {
          return props.fallback(err, reset);
        }
        return props.fallback;
      }}
    >
      {props.children}
    </Errored>
  );
}

export function errorBoundaryFallback(
  context?: string,
): (err: () => unknown, reset: () => void) => JSX.Element {
  return (err, reset) => {
    return <ErrorComponent err={err()} reset={reset} context={context} />;
  };
}

export function ErrorComponent(props: Props) {
  console.error(props.err);

  if (props.err instanceof UnavailableError) {
    return (
      <ErrorLayout>
        <ServerUnavailable reset={props.reset} />
      </ErrorLayout>
    );
  }

  if (props.err instanceof NotFoundError) {
    return (
      <ErrorLayout>
        <ErrorPanel
          accent="muted"
          icon={<Search size={32} />}
          title="Not found"
          message={
            props.err.message ||
            props.context ||
            "The requested resource doesn't exist."
          }
        />
      </ErrorLayout>
    );
  }

  if (props.err instanceof BadRequestError) {
    return (
      <ErrorLayout>
        <ErrorPanel
          icon={<OctagonAlert size={32} />}
          title="Request failed"
          message={
            props.context
              ? `${props.context} (${props.err.message})`
              : props.err.message
          }
          retry={props.reset}
        />
      </ErrorLayout>
    );
  }

  if (props.err instanceof InternalServerError) {
    return (
      <ErrorLayout>
        <ErrorPanel
          icon={<OctagonAlert size={32} />}
          title="Internal server error"
          message={props.err.message || props.context}
          retry={props.reset}
        />
      </ErrorLayout>
    );
  }

  return (
    <ErrorLayout>
      <ErrorPanel
        icon={<TriangleAlert size={32} />}
        title="Something went wrong"
        message={
          props.context ??
          (props.err instanceof Error
            ? props.err.message
            : "An unexpected error occurred.")
        }
        retry={props.reset}
      />
    </ErrorLayout>
  );
}
