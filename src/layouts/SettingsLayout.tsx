import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import type { Section } from "@/pages/Settings/sections";

export function SettingsLayout(
  props: ParentProps<{ section: Section; status?: JSX.Element }>,
) {
  return (
    <div class="mx-auto w-full max-w-240 min-w-0 space-y-6 pt-3 pb-12 sm:pt-6">
      <header class="space-y-1">
        <div class="flex items-center justify-between gap-2">
          <h1 class="text-2xl font-semibold tracking-tight">
            {props.section.label}
          </h1>
          {props.status}
        </div>
        <p class="text-muted-foreground text-sm">{props.section.description}</p>
      </header>
      {props.children}
    </div>
  );
}
