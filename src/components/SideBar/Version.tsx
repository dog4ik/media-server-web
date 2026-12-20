import { Show } from "solid-js";
import { queryApi } from "@/utils/queryApi";

export default function Version() {
  let version = queryApi.useQuery("get", "/api/version", () => ({
    parseAs: "text",
  }));

  return (
    <>
      {/*
       * Global is defined in vite.config.ts
       * @ts-ignore */}
      <span class="text-secondary text-xs">web ui {__CLIENT_VERSION__}</span>
      <span class="text-secondary text-xs">
        <Show when={version.isError} fallback={version.latest()}>
          Version is not available
        </Show>
      </span>
    </>
  );
}
