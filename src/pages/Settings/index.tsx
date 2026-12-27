import { For, Loading, Match, Show, Switch } from "solid-js";
import promptConfirm from "@/components/modals/ConfirmationModal";
import { Setting } from "@/components/Settings/Setting";
import { useSettingsContext } from "@/context/SettingsContext";
import { SettingsLayout } from "@/layouts/SettingsLayout";
import { Button } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { type Panel, type ServerSection, sections } from "./sections";

function SaveStatus() {
  const { saveStatus, save, discard, error } = useSettingsContext();
  return (
    <div
      role="status"
      class={[
        "text-muted-foreground flex flex-wrap items-center gap-2 text-sm empty:hidden",
        {
          "bg-background fixed top-18 right-4 left-4 z-30 rounded-xl border p-3 shadow-lg sm:left-auto sm:max-w-lg":
            saveStatus() === "failed",
        },
      ]}
    >
      <Switch>
        <Match when={saveStatus() === "pending"}>Saving…</Match>
        <Match when={saveStatus() === "resetting"}>Resetting…</Match>
        <Match when={saveStatus() === "saved"}>Saved</Match>
        <Match when={saveStatus() === "failed"}>
          <span class="text-destructive">{error()}</span>
          <Button size="sm" variant="outline" onClick={() => save()}>
            Retry
          </Button>
          <Button size="sm" variant="ghost" onClick={discard}>
            Discard unsaved edits
          </Button>
        </Match>
      </Switch>
    </div>
  );
}

function ResetPanel() {
  const { reset, hasPendingWork } = useSettingsContext();
  async function confirmReset() {
    if (
      await promptConfirm(
        "Restore all server settings to their defaults? This clears your folder list and provider credentials.",
      )
    ) {
      await reset();
    }
  }
  return (
    <section class="border-destructive/50 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5">
      <div class="space-y-1">
        <h2 class="text-base font-semibold">Reset server configuration</h2>
        <p class="text-muted-foreground text-sm">
          Restore defaults across all server settings.
        </p>
      </div>
      <Button
        variant="destructive"
        disabled={hasPendingWork()}
        onClick={confirmReset}
      >
        Restore defaults
      </Button>
    </section>
  );
}

function SettingsPanel(props: { panel: Panel }) {
  return (
    <section class="bg-card/40 overflow-hidden rounded-xl border">
      <h2 class="bg-card/60 border-b px-4 py-3.5 text-base font-semibold sm:px-5">
        {props.panel.title}
      </h2>
      <div class="divide-y px-4 sm:px-5">
        <For each={props.panel.fields}>
          {(key) => <Setting setting={key} />}
        </For>
      </div>
    </section>
  );
}

export default function ServerSettingsPage(props: { section: ServerSection }) {
  const { remoteSettings, saveStatus } = useSettingsContext();
  return (
    <SettingsLayout section={props.section} status={<SaveStatus />}>
      <Loading fallback={<Skeleton class="h-60 rounded-xl" />}>
        <Show when={remoteSettings.data}>
          <div inert={saveStatus() === "resetting"} class="space-y-6">
            <For each={props.section.panels}>
              {(panel) => <SettingsPanel panel={panel} />}
            </For>
            <Show when={props.section === sections.system}>
              <ResetPanel />
            </Show>
          </div>
        </Show>
      </Loading>
    </SettingsLayout>
  );
}
