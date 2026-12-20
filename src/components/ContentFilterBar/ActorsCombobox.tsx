import X from "@lucide/solid/icons/x";
import { createMemo, createSignal, For, Loading, latest, Show } from "solid-js";
import { Badge } from "@/ui/badge";
import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemLabel,
  ComboboxPortal,
  ComboboxTrigger,
} from "@/ui/combobox";
import { extendActor } from "@/utils/library";
import { queryApi, queryClient } from "@/utils/queryApi";
import type { Schemas } from "@/utils/serverApi";
import useDebounce from "@/utils/useDebounce";
import FallbackImage from "../FallbackImage";

type Props = {
  onFilter: (actors: number[] | undefined) => void;
};

export function ActorsCombobox(props: Props) {
  const [, search, setSearch] = useDebounce(250, () => "");
  const actors = createMemo(() => {
    const term = search();
    return queryClient
      .fetchQuery(
        queryApi.queryOptions("get", "/api/actor/list", () => ({
          params: { query: { take: 24, search: term } },
        }))(),
      )
      .then(
        ({ data }) => data,
        () => [],
      );
  });
  const [selectedActors, setSelectedActors] = createSignal<Schemas["Actor"][]>(
    [],
  );
  const options = createMemo(() => {
    const selected = selectedActors();
    const selectedIds = new Set(selected.map((actor) => actor.local?.id));
    const suggestions = latest(actors)?.filter(
      (actor) => !selectedIds.has(actor.local?.id),
    );
    return [...selected, ...(suggestions ?? [])];
  });

  return (
    <Loading>
      <Show when={options()}>
        {(suggestions) => (
          <Combobox
            options={suggestions()}
            multiple
            value={selectedActors()}
            onInputChange={(value) => setSearch(value.trim())}
            defaultFilter={() => true}
            onChange={(actors) => {
              setSelectedActors(actors);
              props.onFilter(
                actors.length
                  ? actors.map((actor) => actor.local!.id)
                  : undefined,
              );
            }}
            optionValue={(v) => v.local?.id!}
            optionTextValue="name"
            triggerMode="focus"
            placeholder="Actors filter"
            itemComponent={(props) => (
              <ComboboxItem item={props.item}>
                <FallbackImage
                  alt="Actor mini poster"
                  srcList={extendActor(props.item.rawValue).posterList()}
                  width={50}
                  height={50}
                  class="overflow-hidden rounded-full object-cover"
                />
                <ComboboxItemLabel>
                  {props.item.rawValue.name}
                </ComboboxItemLabel>
              </ComboboxItem>
            )}
          >
            <ComboboxControl<
              Schemas["Actor"]
            > class="h-full min-h-9 w-full max-w-sm">
              {(state) => (
                <>
                  <div class="flex flex-wrap items-center gap-1">
                    <For each={state.selectedOptions()}>
                      {(option) => (
                        <Badge class="rounded-sm">
                          {option.name}
                          <button
                            type="button"
                            class="rounded-full"
                            onClick={() => {
                              state.remove(option);
                            }}
                          >
                            <X size={15} />
                          </button>
                        </Badge>
                      )}
                    </For>
                    <ComboboxInput />
                  </div>
                  <ComboboxTrigger />
                </>
              )}
            </ComboboxControl>
            <ComboboxPortal>
              <ComboboxContent class="h-96" />
            </ComboboxPortal>
          </Combobox>
        )}
      </Show>
    </Loading>
  );
}
