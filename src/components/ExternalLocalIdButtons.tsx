import { Link, linkOptions } from "@tanstack/solid-router";
import { For, Show } from "solid-js";
import { buttonVariants } from "@/ui/button";
import type { Schemas } from "@/utils/serverApi";
import ProviderLogo from "./ProviderLogo";

type Props = {
  id: string;
  current_provider: Schemas["MetadataProvider"];
  ids: Schemas["ExternalIdMetadata"][];
} & ({ contentType: "movie" } | { contentType: "show"; season?: number });

const PROVIDER_LABELS: Partial<Record<Schemas["MetadataProvider"], string>> = {
  local: "Local library",
  tmdb: "TMDB",
  tvdb: "TVDB",
};

export function ExternalLocalIdButtons(props: Props) {
  function navigationUrl(provider: Schemas["MetadataProvider"], id: string) {
    if (props.contentType === "movie") {
      return linkOptions({
        to: "/movies/$id",
        params: { id },
        search: { provider },
      });
    } else {
      return linkOptions({
        to: "/shows/$id",
        params: { id },
        search: { provider, season: props.season },
      });
    }
  }

  return (
    <For each={props.ids}>
      {(id) => (
        <Show
          when={
            id.provider === "local" ||
            id.provider === "tmdb" ||
            id.provider === "tvdb"
          }
        >
          <Link
            class={`${buttonVariants({ variant: "secondary", size: "icon-lg" })} p-1`}
            aria-label={PROVIDER_LABELS[id.provider] ?? id.provider}
            title={PROVIDER_LABELS[id.provider] ?? id.provider}
            {...navigationUrl(id.provider, id.id)}
          >
            <ProviderLogo provider={id.provider} />
          </Link>
        </Show>
      )}
    </For>
  );
}
