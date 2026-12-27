import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import X from "@lucide/solid/icons/x";
import { For, Match, Show, Switch } from "solid-js";
import {
  type SettingValue,
  useSettingsContext,
} from "@/context/SettingsContext";
import { Button } from "@/ui/button";
import {
  NumberField,
  NumberFieldDecrementTrigger,
  NumberFieldGroup,
  NumberFieldIncrementTrigger,
  NumberFieldInput,
} from "@/ui/number-field";
import {
  SwitchControl,
  SwitchInput,
  SwitchThumb,
  Switch as SwitchToggle,
} from "@/ui/switch";
import { TextField, TextFieldInput } from "@/ui/textfield";
import type { Schemas } from "@/utils/serverApi";
import { SETTINGS, type SettingKey } from "@/utils/settingsDescriptors";
import FileInput, { AddDirectory } from "../ui/FileInput";
import { LanguagePicker } from "./LanguagePicker";

function Directories(props: {
  values: string[];
  onChange: (val: string[]) => void;
}) {
  function edit(index: number, path: string) {
    const files = [...props.values];
    files[index] = path;
    props.onChange(files);
  }
  function remove(index: number) {
    props.onChange(props.values.filter((_, i) => i !== index));
  }
  return (
    <div class="space-y-2 empty:hidden">
      <For each={props.values}>
        {(file, idx) => (
          <div class="flex min-w-0 gap-1">
            <FileInput
              directory
              value={file}
              onChange={(val) => edit(idx(), val)}
            />
            <Button
              variant="ghost"
              size="icon"
              class="text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${file}`}
              onClick={() => remove(idx())}
            >
              <X />
            </Button>
          </div>
        )}
      </For>
    </div>
  );
}

export function Setting(props: { setting: SettingKey }) {
  const { remoteSettings, changedSettings, change } = useSettingsContext();
  const field = () => SETTINGS[props.setting];
  const remote = () => remoteSettings.data?.[props.setting];
  const value = () =>
    changedSettings()[props.setting] ??
    remote()?.config_value ??
    remote()?.default_value;
  const pathInput = () =>
    field().input === "file" || field().input === "directory";
  const folders = () => field().input === "folders";
  const inline = () => !pathInput() && !folders();

  function textInputType() {
    if (field().input === "password") return "password";
    return "text";
  }

  function update(next: SettingValue) {
    change(props.setting, next);
  }

  function addDirectory(path: string) {
    const current = value();
    if (Array.isArray(current)) update([...current, path]);
  }

  function override() {
    if (remote()?.cli_value != null)
      return "Overridden by a command-line argument";
    if (remote()?.env_value != null)
      return "Overridden by an environment variable";
  }

  return (
    <Show when={remote()}>
      <div
        id={props.setting}
        class={[
          "flex min-w-0 scroll-mt-20 flex-col gap-3 py-4",
          {
            "lg:flex-row lg:items-center lg:justify-between lg:gap-8": inline(),
          },
        ]}
      >
        <div class="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <h3 class="text-sm font-medium">
              <a class="hover:underline" href={`#${props.setting}`}>
                {field().label}
              </a>
            </h3>
            <p class="text-muted-foreground text-sm leading-5">
              {field().description}
            </p>
            <Show when={remote()?.require_restart}>
              <p class="text-muted-foreground text-xs">
                Requires a server restart
              </p>
            </Show>
            <Show when={override()}>
              <p class="text-foreground flex items-center gap-1.5 text-xs">
                <TriangleAlert class="size-3.5 shrink-0" />
                {override()}
              </p>
            </Show>
          </div>
          <Show when={folders()}>
            <AddDirectory onAdd={addDirectory} />
          </Show>
        </div>
        <div class={["min-w-0 empty:hidden", { "lg:shrink-0": inline() }]}>
          <Switch
            fallback={
              <TextField
                class="lg:w-72"
                value={(value() as string) ?? ""}
                onChange={update}
              >
                <TextFieldInput
                  type={textInputType()}
                  autocomplete="off"
                  aria-label={field().label}
                  class="bg-background w-full min-w-0"
                />
              </TextField>
            }
          >
            <Match when={props.setting === "metadata_language"}>
              <LanguagePicker
                label={field().label}
                value={value() as Schemas["Language"]}
                onChange={(language) => {
                  if (language) update(language);
                }}
                placeholder="Select metadata language"
              />
            </Match>
            <Match when={folders()}>
              <Directories values={value() as string[]} onChange={update} />
            </Match>
            <Match when={pathInput()}>
              <FileInput
                directory={field().input === "directory"}
                value={value() as string}
                onChange={update}
              />
            </Match>
            <Match when={typeof value() === "boolean"}>
              <SwitchToggle
                onChange={update}
                checked={value() as boolean}
                class="flex w-fit cursor-pointer"
              >
                <SwitchInput aria-label={field().label} />
                <SwitchControl>
                  <SwitchThumb />
                </SwitchControl>
              </SwitchToggle>
            </Match>
            <Match when={typeof value() === "number"}>
              <NumberField
                class="bg-background w-36 rounded-md"
                format={false}
                value={value() as number}
                onChange={(raw) => {
                  if (raw !== "" && Number.isFinite(Number(raw)))
                    update(Number(raw));
                }}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrementTrigger
                    aria-label={`Decrease ${field().label}`}
                  />
                  <NumberFieldInput aria-label={field().label} />
                  <NumberFieldIncrementTrigger
                    aria-label={`Increase ${field().label}`}
                  />
                </NumberFieldGroup>
              </NumberField>
            </Match>
          </Switch>
        </div>
      </div>
    </Show>
  );
}
