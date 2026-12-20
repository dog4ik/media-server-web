import {
  createEffect,
  createSignal,
  Loading,
  type ParentProps,
  Show,
} from "solid-js";

type Props = {
  showDelay?: number;
  title?: string;
};

export default function Loader(props: Props) {
  const [show, setShow] = createSignal(false);
  createEffect(
    () => props.showDelay,
    (delay) => {
      setShow(false);
      if (!delay) return;
      const timer = setTimeout(() => setShow(true), delay);
      return () => clearTimeout(timer);
    },
  );

  return (
    <div class="flex size-full items-center justify-center">
      <Show when={!props.showDelay || show()}>
        <img
          class="animate-ping"
          src="/monkaw.webp"
          alt={props.title ?? ""}
          height={60}
          width={60}
        />
      </Show>
    </div>
  );
}

type SuspenseLoaderProps = {
  name: string;
};

export function SuspenseLoader(props: SuspenseLoaderProps & ParentProps) {
  return (
    <Loading fallback={<Loader title={props.name} showDelay={100} />}>
      {props.children}
    </Loading>
  );
}
