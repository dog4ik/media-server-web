import type { JSX } from "@solidjs/web";
import {
  constructTable,
  type RowData,
  type TableFeatures,
  type TableOptions,
} from "@tanstack/table-core";
import type { TableReactivityBindings } from "@tanstack/table-core/reactivity";
import {
  $PROXY,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  getOwner,
  merge,
  runWithOwner,
  untrack,
} from "solid-js";

export * from "@tanstack/table-core";

// Table Core 9 uses atoms. The published Solid adapter still targets Solid 1.
function solidReactivity(): TableReactivityBindings {
  const owner = getOwner();

  function readonlyAtom<T>(get: () => T) {
    return {
      get,
      subscribe(
        observer: ((value: T) => void) | { next?: (value: T) => void },
      ) {
        const unsubscribe = runWithOwner(owner, () =>
          createRoot((dispose) => {
            createEffect(
              get,
              (value) => {
                if (typeof observer === "function") observer(value);
                else observer.next?.(value);
              },
              { defer: true },
            );
            return dispose;
          }),
        );
        return { unsubscribe };
      },
    };
  }

  return {
    createOptionsStore: false,
    wrapExternalAtoms: false,
    addSubscription: () => {},
    untrack,
    batch: (update) => update(),
    schedule: queueMicrotask,
    createReadonlyAtom: (compute, options) =>
      readonlyAtom(
        createMemo(compute, { lazy: true, equals: options?.compare }),
      ),
    createWritableAtom: (initialValue, options) => {
      const [get, set] = createSignal(() => initialValue, {
        equals: options?.compare,
        ownedWrite: true,
      });
      return { ...readonlyAtom(get), set };
    },
  };
}

export function createTable<
  TFeatures extends TableFeatures,
  TData extends RowData,
>(options: TableOptions<TFeatures, TData>) {
  const data = createMemo(() => {
    const rows = options.data;
    return $PROXY in rows ? rows.slice() : rows;
  });
  type Options = TableOptions<TFeatures, TData>;
  // Solid's merge preserves accessors; Table Core's generic options are
  // conditional types, so keep the assertion at the merge boundary.
  const liveOptions = merge(options, {
    features: { ...options.features, coreReactivityFeature: solidReactivity() },
    get data() {
      return data();
    },
    mergeOptions: (base: Options, next: Partial<Options>) =>
      merge(base, next) as Options,
  }) as Options;

  return untrack(() => {
    const table = constructTable<TFeatures, TData>(liveOptions);
    // Core 9 spreads options at construction, so reconnect the live data getter.
    table.setOptions(() => liveOptions);
    return table;
  });
}

export function flexRender<T>(
  template: ((props: T) => unknown) | string | undefined,
  props: T,
): JSX.Element {
  return (
    typeof template === "function" ? template(props) : template
  ) as JSX.Element;
}
