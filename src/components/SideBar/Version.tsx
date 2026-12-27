import { Show } from "solid-js";
import { queryApi } from "@/utils/queryApi";

declare const __CLIENT_VERSION__: string;

export default function Version() {
  let version = queryApi.useQuery(
    "get",
    "/api/version",
    () => ({
      parseAs: "text",
    }),
    () => ({ staleTime: 5 * 60_000 }),
  );

  return (
    <>
      <span class="text-muted-foreground text-xs">
        web ui {__CLIENT_VERSION__}
      </span>
      <span class="text-muted-foreground text-xs">
        <Show when={version.isError} fallback={version.latest()}>
          Version is not available
        </Show>
      </span>
    </>
  );
}
