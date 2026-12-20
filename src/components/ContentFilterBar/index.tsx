import { onCleanup } from "solid-js";
import { TextField, TextFieldInput } from "@/ui/textfield";
import { ActorsCombobox } from "./ActorsCombobox";

type WatchStatus = "watched" | "inprogress" | "unwatched" | "any";

type FilterState = {
  titleFilter: undefined | string;
  watchState: WatchStatus;
  actorFilter: undefined | number[];
};

type Props = {
  onChange: (state: FilterState) => void;
  state: FilterState;
};

const DEBOUNCE_DURATION = 250;
export const DEFAULT_FILTER_STATE: FilterState = {
  titleFilter: undefined,
  actorFilter: undefined,
  watchState: "any",
};

export function ContentFilterBar(props: Props) {
  let timeout: ReturnType<typeof setTimeout>;

  function updateState<T extends keyof FilterState>(
    key: T,
    value: FilterState[T],
  ) {
    props.onChange({ ...props.state, [key]: value });
  }

  function onInput(text: string) {
    clearTimeout(timeout);
    timeout = setTimeout(
      () => updateState("titleFilter", text.trim() || undefined),
      DEBOUNCE_DURATION,
    );
  }
  onCleanup(() => clearTimeout(timeout));

  return (
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
      <TextField class="bg-secondary text-secondary-foreground w-full sm:max-w-3xs">
        <TextFieldInput
          onInput={(e) => onInput(e.currentTarget.value)}
          placeholder="Filter"
        />
      </TextField>

      <ActorsCombobox
        onFilter={(actors) => updateState("actorFilter", actors)}
      />
    </div>
  );
}
