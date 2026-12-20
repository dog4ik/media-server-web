import type { JSX } from "@solidjs/web";
import { type Accessor, Loading, Show } from "solid-js";

type Props<T> = {
  when: T | undefined | null | false;
  fallback?: JSX.Element;
  children: JSX.Element | ((item: Accessor<NonNullable<T>>) => JSX.Element);
};

export default function Showspense<T>(props: Props<T>) {
  return (
    <Loading fallback={props.fallback}>
      <Show when={props.when}>
        {(item) =>
          typeof props.children === "function"
            ? props.children(item)
            : props.children
        }
      </Show>
    </Loading>
  );
}
