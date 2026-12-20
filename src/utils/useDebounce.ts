import { createSignal, onCleanup } from "solid-js";

export default function useDebounce<T>(time: number, initialValue: () => T) {
  let [input, setInput] = createSignal<T>(initialValue);
  let [deferredInput, setDeferredInput] = createSignal<T>(initialValue);
  let timeout: ReturnType<typeof setTimeout>;
  onCleanup(() => clearTimeout(timeout));
  let setter = (value: T, options?: { immediate?: boolean }) => {
    setInput(() => value);
    clearTimeout(timeout);
    if (options?.immediate) {
      setDeferredInput(() => value);
      return;
    }
    timeout = setTimeout(() => setDeferredInput(() => value), time);
  };
  return [input, deferredInput, setter] as const;
}
