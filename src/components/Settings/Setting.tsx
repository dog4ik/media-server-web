import CirclePlus from "@lucide/solid/icons/circle-plus";
import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import X from "@lucide/solid/icons/x";
import clsx from "clsx";
import {
  createMemo,
  createSignal,
  For,
  Match,
  type ParentProps,
  Show,
  Switch,
} from "solid-js";
import {
  type SettingsValuesObject,
  useSettingsContext,
} from "@/context/SettingsContext";
import { Alert, AlertDescription, AlertTitle } from "@/ui/alert";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/ui/dialog";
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
import type { Schemas } from "../../utils/serverApi";
import { SETTINGS, type Settings } from "../../utils/settingsDescriptors";
import { FilePicker } from "../FilePicker";
import FileInput from "../ui/FileInput";
import SectionSubTitle from "./SectionSubTitle";

type Props = {
  data: Settings[keyof Settings];
  remote: Schemas["ConfigSchema"][number];
};

export type InputPropType = number | string | boolean | string[];

type InputProps<T extends InputPropType> = {
  label?: string;
  onInput: (val: T) => void;
  onChange?: (val: T) => void;
  placeholder?: string;
  value: T;
  disabled?: boolean;
};

export function InferredInput<T extends InputPropType>(props: InputProps<T>) {
  return (
    <Switch>
      <Match when={typeof props.value === "string"}>
        <TextField
          class="w-full max-w-xs"
          value={props.value as string}
          disabled={props.disabled}
          onChange={(value) => props.onInput(value as T)}
        >
          <TextFieldInput
            aria-label={props.label}
            placeholder={props.placeholder}
          />
        </TextField>
      </Match>
      <Match when={typeof props.value === "number"}>
        <NumberField
          onChange={(value) => {
            const number = value === "" ? NaN : Number(value);
            if (Number.isFinite(number)) props.onInput(number as T);
          }}
          defaultValue={props.value as number}
          disabled={props.disabled}
          format={false}
        >
          <NumberFieldGroup>
            <NumberFieldDecrementTrigger aria-label="Decrement" />
            <NumberFieldInput />
            <NumberFieldIncrementTrigger aria-label="Increment" />
          </NumberFieldGroup>
        </NumberField>
      </Match>
      <Match when={typeof props.value === "boolean"}>
        <SwitchToggle
          onChange={(val) => props.onInput(val as T)}
          checked={props.value as boolean}
        >
          <SwitchInput aria-label={props.label} />
          <SwitchControl>
            <SwitchThumb />
          </SwitchControl>
        </SwitchToggle>
      </Match>
      <Match when={Array.isArray(props.value)}>
        <TextArrayInput
          value={props.value as string[]}
          placeholder={props.placeholder}
          onInput={(val) => props.onInput(val as T)}
        />
      </Match>
    </Switch>
  );
}

function TextArrayInput(props: InputProps<string[]>) {
  let [fieldsAmount, setFieldsAmount] = createSignal(() => props.value.length);
  let [fields, setFields] = createSignal(() => [...props.value]);
  function onChange(idx: number, data: string) {
    const next = [...fields()];
    next[idx] = data;
    setFields(next);
    props.onInput(next);
  }
  function onRemove(idx: number) {
    const next = fields().filter((_, i) => i !== idx);
    setFields(next);
    setFieldsAmount(fieldsAmount() - 1);
    props.onInput(next);
  }
  function onAdd() {
    let last = fields().at(-1);
    if (last !== "") {
      setFields((list) => [...list, ""]);
      setFieldsAmount(fieldsAmount() + 1);
    }
  }
  return (
    <div class="flex flex-col">
      <For each={[...Array(fieldsAmount())]}>
        {(_, idx) => (
          <div class="flex items-center justify-between">
            <InferredInput
              value={fields()[idx()]}
              onInput={(input) => onChange(idx(), input)}
              placeholder={props.placeholder}
            />
            <button type="button" class="btn" onClick={() => onRemove(idx())}>
              Remove
            </button>
          </div>
        )}
      </For>
      <button
        type="button"
        onClick={onAdd}
        class="flex h-12 w-full items-center justify-center rounded-xl bg-white/80"
      >
        <CirclePlus size={30} />
      </button>
    </div>
  );
}

type SecretInputProps = {
  value: string;
  placeholder?: string;
  onChange: (val: string) => void;
};

export function SecretInput(props: SecretInputProps) {
  return (
    <TextField onChange={(s) => props.onChange(s)}>
      <TextFieldInput
        value={props.value}
        class={"[-webkit-text-security:disc]"}
        placeholder={props.placeholder}
      />
    </TextField>
  );
}

type FileInputsProps = {
  values: string[];
  onChange: (val: string[]) => void;
};

function FileInputs(props: FileInputsProps) {
  let [modalOpen, setModalOpen] = createSignal(false);
  let clone = () => [...props.values];

  function onChange(idx: number, data: string) {
    let files = clone();
    files[idx] = data;
    props.onChange(files);
  }
  function onRemove(idx: number) {
    let files = clone();
    files = files.filter((_, i) => i !== idx);
    props.onChange(files);
  }
  function onAdd(val: string) {
    let files = clone();
    let last = files.at(-1);
    if (last !== "") {
      files.push(val);
    }
    setModalOpen(false);
    props.onChange(files);
  }
  return (
    <>
      <Dialog onOpenChange={setModalOpen} open={modalOpen()}>
        <DialogContent class="sm:w-5/6">
          <DialogHeader>
            <DialogTitle>Select directory</DialogTitle>
          </DialogHeader>
          <FilePicker disallowFiles onSubmit={onAdd} />
        </DialogContent>
      </Dialog>
      <div class="space-y-3">
        <For each={props.values}>
          {(file, idx) => (
            <div class="flex w-full">
              <FileInput
                title="Select directory"
                value={file}
                onChange={(val) => onChange(idx(), val)}
              />
              <Button variant={"destructive"} onClick={() => onRemove(idx())}>
                <X size={20} />
              </Button>
            </div>
          )}
        </For>
        <Button
          onClick={() => {
            setModalOpen(true);
          }}
          class="w-full"
        >
          <CirclePlus size={30} />
        </Button>
      </div>
    </>
  );
}

export function Setting(props: Props & ParentProps) {
  let isBool = () =>
    typeof (props.remote.default_value ?? props.remote.config_value) ===
    "boolean";
  return (
    <div class="flex max-w-xl flex-col gap-2 py-4">
      <SectionSubTitle name={props.data.long_name} />
      <div
        class={clsx(
          "flex gap-4",
          isBool() ? "items-center justify-between" : "flex-col justify-center",
        )}
      >
        <p class="text-sm">{props.data.description}</p>
        {props.children}
      </div>
      <Switch>
        <Match when={props.remote.cli_value !== null}>
          <Alert>
            <TriangleAlert size={20} />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              Setting is being overwritten by CLI argument
            </AlertDescription>
          </Alert>
        </Match>
        <Match when={props.remote.env_value !== null}>
          <Alert>
            <TriangleAlert size={20} />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              Setting is being overwritten by environment variable
            </AlertDescription>
          </Alert>
        </Match>
      </Switch>
    </div>
  );
}

type SmartSettingProps<T extends keyof typeof SETTINGS> = {
  setting: T;
};

export function SmartSetting<T extends keyof typeof SETTINGS>(
  props: SmartSettingProps<T>,
) {
  const setting = () => SETTINGS[props.setting];
  const { remoteSettings, changedSettings, change } = useSettingsContext();
  const remoteSetting = createMemo(() => {
    const value = remoteSettings.data?.[props.setting];
    if (setting().typeHint === undefined && value?.default_value === null) {
      throw Error("Nullable settings require a type hint");
    }
    return value;
  });
  const handleUpdate = (value: InputPropType) =>
    change(props.setting, value as SettingsValuesObject[T]);

  return (
    <Show when={remoteSetting()}>
      {(remoteSetting) => (
        <Setting data={setting()} remote={remoteSetting()}>
          <Switch
            fallback={
              <InferredInput
                label={setting().long_name}
                onInput={handleUpdate}
                value={
                  changedSettings[props.setting] ??
                  remoteSettings.data?.[props.setting].config_value ??
                  remoteSettings.data?.[props.setting].default_value!
                }
              />
            }
          >
            <Match when={setting().typeHint === "string"}>
              <TextField class="w-full max-w-xs">
                <TextFieldInput
                  value={
                    (changedSettings[props.setting] as string) ??
                    remoteSettings.data?.[props.setting].config_value ??
                    remoteSettings.data?.[props.setting].default_value!
                  }
                  onInput={(e) => handleUpdate(e.currentTarget.value as T)}
                />
              </TextField>
            </Match>
            <Match when={setting().typeHint === "path"}>
              <FileInput
                title="Select file"
                onChange={handleUpdate}
                value={
                  (changedSettings[props.setting] ??
                    remoteSettings.data?.[props.setting].config_value ??
                    remoteSettings.data?.[props.setting]
                      .default_value) as string
                }
              />
            </Match>
            <Match when={setting().typeHint === "pathArr"}>
              <FileInputs
                onChange={handleUpdate}
                values={
                  (changedSettings[props.setting] ??
                    remoteSettings.data?.[props.setting].config_value ??
                    remoteSettings.data?.[props.setting]
                      .default_value!) as string[]
                }
              />
            </Match>
            <Match when={setting().typeHint === "secret"}>
              <SecretInput
                onChange={handleUpdate}
                value={
                  (changedSettings[props.setting] ??
                    remoteSettings.data?.[props.setting].config_value ??
                    remoteSettings.data?.[props.setting]
                      .default_value!) as string
                }
              />
            </Match>
          </Switch>
        </Setting>
      )}
    </Show>
  );
}
