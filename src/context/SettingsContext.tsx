import { useBlocker } from "@tanstack/solid-router";
import {
  createContext,
  createSignal,
  Errored,
  onCleanup,
  type ParentProps,
} from "solid-js";
import { errorBoundaryFallback } from "@/components/Error";
import { useRequiredContext } from "@/lib/context";
import { sectionAt } from "@/pages/Settings/sections";
import { queryApi } from "@/utils/queryApi";
import { type Schemas, server } from "@/utils/serverApi";
import { SETTINGS, type SettingKey } from "@/utils/settingsDescriptors";
import { useNotifications } from "./NotificationContext";

type Field = Schemas["ConfigSchema"][number];
type Values = {
  [K in SettingKey]: Extract<Field, { key: K }>["default_value"];
};
export type SettingValue = Values[SettingKey];
type SaveStatus = "idle" | "pending" | "saved" | "failed" | "resetting";

const SettingsContext =
  createContext<ReturnType<typeof createSettingsContext>>();
export const useSettingsContext = () =>
  useRequiredContext(SettingsContext, "SettingsContext");

function sameValue(left: unknown, right: unknown) {
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length && left.every((item, i) => item === right[i])
    );
  }
  return left === right;
}

function createSettingsContext() {
  const notify = useNotifications();
  const [changedSettings, setChangedSettings] = createSignal<Partial<Values>>(
    {},
  );
  const [saveStatus, setSaveStatus] = createSignal<SaveStatus>("idle");
  const [error, setError] = createSignal("");
  const remoteSettings = queryApi.useQuery(
    "get",
    "/api/configuration",
    () => ({}),
    () => ({
      staleTime: 5000,
      throwOnError: (_error, query) => !query.state.data,
      select: (data) =>
        Object.fromEntries(
          data.map((setting) => [setting.key, setting]),
        ) as Record<SettingKey, Field>,
    }),
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  let saving: Promise<boolean> | undefined;
  onCleanup(() => clearTimeout(timer));

  function hasPendingWork() {
    return saveStatus() !== "idle" && saveStatus() !== "saved";
  }

  function change<K extends SettingKey>(key: K, value: Values[K]) {
    const remote = remoteSettings.data?.[key];
    if (!remote || saveStatus() === "resetting") return;
    const draft = { ...changedSettings() };
    // During a write even a change back to the previous value has to be sent.
    if (
      !saving &&
      sameValue(value, remote.config_value ?? remote.default_value)
    ) {
      delete draft[key];
    } else {
      draft[key] = value;
    }
    setChangedSettings(draft);
    clearTimeout(timer);
    if (!Object.keys(draft).length) {
      setSaveStatus("idle");
      return;
    }
    setSaveStatus("pending");
    if (!saving) timer = setTimeout(save, 600);
  }

  async function commit() {
    setSaveStatus("pending");
    try {
      let batch = changedSettings();
      while (Object.keys(batch).length) {
        const result = await server.PATCH("/api/configuration", {
          body: batch,
        });
        if (!result.data) throw new Error("Configuration update failed");
        if (result.data.require_restart)
          notify("Restart the server to apply these changes");
        await queryApi.invalidateQueries(
          "get",
          "/api/configuration",
          undefined,
          {},
          { throwOnError: true },
        );
        const rejected = new Set(result.data.errors.map((issue) => issue.key));
        const remaining = { ...changedSettings() };
        for (const key of Object.keys(batch) as SettingKey[]) {
          if (!rejected.has(key) && sameValue(batch[key], remaining[key]))
            delete remaining[key];
        }
        setChangedSettings(remaining);
        if (rejected.size) {
          const labels = [...rejected].map(
            (key) => SETTINGS[key as SettingKey]?.label ?? key,
          );
          setError(`Could not save ${labels.join(", ")}`);
          setSaveStatus("failed");
          return false;
        }
        batch = remaining;
      }
      setSaveStatus("saved");
      timer = setTimeout(() => setSaveStatus("idle"), 2000);
      return true;
    } catch {
      setError("Could not save server settings");
      setSaveStatus("failed");
      return false;
    } finally {
      saving = undefined;
    }
  }

  function save() {
    clearTimeout(timer);
    if (saving) return saving;
    if (!Object.keys(changedSettings()).length) return Promise.resolve(true);
    saving = commit();
    return saving;
  }

  function discard() {
    if (saving) return;
    clearTimeout(timer);
    setChangedSettings({});
    setSaveStatus("idle");
  }

  async function reset() {
    if (hasPendingWork()) return;
    clearTimeout(timer);
    setSaveStatus("resetting");
    try {
      const result = await server.POST("/api/configuration/reset");
      if (!result.response.ok) throw new Error("Reset failed");
      await queryApi.invalidateQueries("get", "/api/configuration");
      notify("Restored default configuration");
    } catch {
      notify("Failed to reset configuration");
    } finally {
      setSaveStatus("idle");
    }
  }

  useBlocker({
    enableBeforeUnload: hasPendingWork,
    shouldBlockFn: async ({ next }) => {
      const section = sectionAt(next.pathname);
      if (section && "panels" in section) return false;
      if (saveStatus() === "resetting" || saveStatus() === "failed")
        return true;
      return !(await save());
    },
  });

  return {
    saveStatus,
    hasPendingWork,
    error,
    save,
    discard,
    reset,
    change,
    changedSettings,
    remoteSettings,
  };
}

export default function SettingsProvider(props: ParentProps) {
  const context = createSettingsContext();
  return (
    <SettingsContext value={context}>
      <Errored fallback={errorBoundaryFallback("Failed to load settings")}>
        {props.children}
      </Errored>
    </SettingsContext>
  );
}
