import ArrowLeft from "@lucide/solid/icons/arrow-left";
import {
  Link,
  type ParsedLocation,
  useRouterState,
} from "@tanstack/solid-router";
import { createEffect, createMemo, For } from "solid-js";
import { groups, type Section, sectionAt } from "@/pages/Settings/sections";

// Keep the full last app URL, including the active season or search filters.
export function useSettingsNavigation() {
  const location = useRouterState({
    select: (state) => state.resolvedLocation ?? state.location,
  });

  return createMemo<{
    section: Section | undefined;
    back: ParsedLocation | undefined;
  }>((previous) => {
    const current = location();
    const section = sectionAt(current.pathname);
    if (section && section === previous?.section) return previous;
    if (section) return { section, back: previous?.back };
    return { section, back: current };
  });
}

type Props = {
  section: Section;
  back: ParsedLocation | undefined;
  onSelect?: () => void;
};

export function SettingsNav(props: Props) {
  return (
    <nav aria-label="Settings" class="text-sidebar-foreground space-y-6 p-3">
      <Link
        to={props.back?.pathname ?? "/"}
        search={props.back?.search}
        hash={props.back?.hash}
        onClick={() => props.onSelect?.()}
        class="hover:bg-sidebar-accent flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
      >
        <ArrowLeft class="size-4" />
        Back to app
      </Link>
      <For each={groups}>
        {(group) => (
          <div>
            <h2 class="text-sidebar-foreground/60 mb-2 px-3 text-xs font-medium tracking-wider uppercase">
              {group.label}
            </h2>
            <SectionLinks
              items={group.items}
              section={props.section}
              onSelect={props.onSelect}
            />
          </div>
        )}
      </For>
    </nav>
  );
}

function SectionLinks(
  props: Pick<Props, "section" | "onSelect"> & { items: Section[] },
) {
  const activeIndex = createMemo(() => props.items.indexOf(props.section));
  let pill!: HTMLDivElement;

  // The grid sizes the highlight to one row. Only slide within the same group.
  createEffect(activeIndex, (index, previous) => {
    if (index < 0) return;
    pill.style.transitionProperty = "opacity";
    if (previous !== undefined && previous >= 0) {
      pill.style.transitionProperty = "opacity, transform";
    }
    pill.style.transform = `translateY(${index * 100}%)`;
  });

  return (
    <div class="relative grid auto-rows-fr">
      <div
        ref={(el) => {
          pill = el;
        }}
        aria-hidden="true"
        class={[
          "pointer-events-none absolute inset-0 row-start-1 row-end-2 py-0.5 ease-out motion-safe:duration-[120ms,180ms]",
          { "opacity-0": activeIndex() < 0 },
        ]}
      >
        <div class="bg-sidebar-accent h-full rounded-xl" />
      </div>
      <For each={props.items}>
        {(item) => (
          <Link
            to={item.path}
            activeOptions={{ exact: true }}
            onClick={() => props.onSelect?.()}
            class="text-sidebar-foreground/75 hover:text-sidebar-foreground [&.active]:text-sidebar-accent-foreground relative my-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 md:py-2"
          >
            <item.icon class="size-4 shrink-0" />
            {item.label}
          </Link>
        )}
      </For>
    </div>
  );
}
