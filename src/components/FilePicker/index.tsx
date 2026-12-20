import FileText from "@lucide/solid/icons/file-text";
import Folder from "@lucide/solid/icons/folder";
import HardDrive from "@lucide/solid/icons/hard-drive";
import House from "@lucide/solid/icons/house";
import Video from "@lucide/solid/icons/video";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Loading,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { Button } from "@/ui/button";
import { TextField, TextFieldInput } from "@/ui/textfield";
import { queryApi, queryClient } from "@/utils/queryApi";
import { type Schemas, server } from "../../utils/serverApi";
import Loader from "../Loader";

type FileType = "file" | "directory" | "disk" | "home" | "videos";

function FileIcon(props: { fileType: FileType }) {
  const size = 20;
  return (
    <Switch>
      <Match when={props.fileType === "file"}>
        <FileText size={size} />
      </Match>
      <Match when={props.fileType === "disk"}>
        <HardDrive size={size} />
      </Match>
      <Match when={props.fileType === "directory"}>
        <Folder size={size} />
      </Match>
      <Match when={props.fileType === "home"}>
        <House size={size} />
      </Match>
      <Match when={props.fileType === "videos"}>
        <Video size={size} />
      </Match>
    </Switch>
  );
}

type EntryRowProps = {
  title: string;
  fileType: FileType;
  onClick: () => void;
  isSelected?: boolean;
  disabled?: boolean;
};

function EntryRow(props: EntryRowProps) {
  return (
    <button
      disabled={props.disabled}
      onClick={() => !props.disabled && props.onClick()}
      class={`flex max-w-full items-center gap-2 truncate overflow-hidden p-2 whitespace-nowrap ${props.disabled ? "text-neutral-400" : "text-white"}`}
      type="button"
      title={props.title}
    >
      <div>
        <FileIcon fileType={props.fileType} />
      </div>
      <span class="truncate text-left">{props.title}</span>
    </button>
  );
}

function directoryKey(path: string) {
  const bytes = new TextEncoder().encode(path);
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_");
}

type Props = {
  onSubmit?: (path: string) => void;
  onChange?: (path: string) => void;
  initialDir?: string;
  disallowFiles?: boolean;
};

export function FilePicker(props: Props) {
  const [dirKey, setDirKey] = createSignal<string>();
  const [outputPath, setOutputPath] = createSignal<string>();
  const selectedDirKey = () =>
    dirKey() ?? (props.initialDir ? directoryKey(props.initialDir) : undefined);
  const selectedPath = () => outputPath() ?? props.initialDir;

  const directory = createMemo(() => {
    const key = selectedDirKey();
    if (!key) return undefined;
    return queryClient
      .fetchQuery(
        queryApi.queryOptions("get", "/api/file_browser/browse/{key}", () => ({
          params: { path: { key } },
        }))(),
      )
      .then(
        (data) => ({ data, error: undefined }),
        (error: Error) => ({ data: undefined, error: error.message }),
      );
  });

  let pathInputTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(pathInputTimer));

  function handlePathInput(path: string) {
    setOutputPath(path);
    clearTimeout(pathInputTimer);
    pathInputTimer = setTimeout(() => setDirKey(directoryKey(path)), 250);
  }

  let locations = queryApi.useQuery("get", "/api/file_browser/root_dirs");

  function handleDirSelect(file: Schemas["BrowseFile"]) {
    clearTimeout(pathInputTimer);
    setDirKey(file.key);
    setOutputPath(file.path);
  }

  function handleFileSelect(file: Schemas["BrowseFile"]) {
    clearTimeout(pathInputTimer);
    setOutputPath(file.path);
  }

  createEffect(selectedPath, (path) => {
    if (path !== undefined) props.onChange?.(path);
  });

  async function handleBack(currentKey: string) {
    let parent = await server
      .GET("/api/file_browser/parent/{key}", {
        params: { path: { key: currentKey } },
      })
      .then((d) => d.data);
    if (parent && selectedDirKey() === currentKey) {
      handleDirSelect(parent);
    }
  }

  return (
    <Loading>
      <div class="bg-background w-full space-y-2 rounded-md border p-2">
        <div class="flex">
          <TextField
            class="w-full"
            value={selectedPath() ?? ""}
            onChange={handlePathInput}
          >
            <TextFieldInput />
          </TextField>
          <Show when={props.onSubmit}>
            <Button
              onClick={() => {
                const path = selectedPath();
                if (path) props.onSubmit?.(path);
              }}
              disabled={!selectedPath()}
            >
              Submit
            </Button>
          </Show>
        </div>
        <Show when={locations.latest()}>
          {(locations) => (
            <div class="grid h-[60vh] grid-cols-3 justify-between divide-x sm:h-96">
              <div class="grow-0 flex-col overflow-y-auto">
                <Show when={locations().home}>
                  {(home) => (
                    <EntryRow
                      fileType="home"
                      title={home().path}
                      onClick={() => handleDirSelect(home())}
                    />
                  )}
                </Show>
                <For each={locations().show_dirs}>
                  {(dir) => (
                    <EntryRow
                      fileType="videos"
                      title={dir.path}
                      onClick={() => handleDirSelect(dir)}
                    />
                  )}
                </For>
                <For each={locations().movie_dirs}>
                  {(dir) => (
                    <EntryRow
                      fileType="videos"
                      title={dir.path}
                      onClick={() => handleDirSelect(dir)}
                    />
                  )}
                </For>
                <Show when={locations().videos}>
                  {(videos) => (
                    <EntryRow
                      fileType="videos"
                      title={videos().path}
                      onClick={() => handleDirSelect(videos())}
                    />
                  )}
                </Show>
                <Show when={locations().root}>
                  {(root) => (
                    <EntryRow
                      fileType="directory"
                      title={root().path}
                      onClick={() => handleDirSelect(root())}
                    />
                  )}
                </Show>
                <For each={locations().disks}>
                  {(disk) => (
                    <EntryRow
                      fileType="disk"
                      title={disk.path}
                      onClick={() => handleDirSelect(disk)}
                    />
                  )}
                </For>
              </div>
              <div class="col-span-2 flex-col overflow-y-auto">
                <Show when={selectedDirKey()}>
                  {(key) => (
                    <EntryRow
                      fileType="directory"
                      title="..[Back]"
                      onClick={() => handleBack(key())}
                    />
                  )}
                </Show>
                <Loading fallback={<Loader showDelay={200} />}>
                  <Show when={directory()?.error}>
                    {(error) => (
                      <div class="flex size-full items-center justify-center">
                        Directory is unavailable: {error()}
                      </div>
                    )}
                  </Show>
                  <Show when={directory()?.data}>
                    {(dir) => (
                      <>
                        <For
                          each={dir().directories}
                          keyed={(entry) => entry.key}
                        >
                          {(childDir) => (
                            <EntryRow
                              onClick={() => handleDirSelect(childDir())}
                              title={childDir().title}
                              fileType="directory"
                            />
                          )}
                        </For>
                        <For each={dir().files} keyed={(entry) => entry.key}>
                          {(childFile) => (
                            <EntryRow
                              disabled={props.disallowFiles}
                              onClick={() => handleFileSelect(childFile())}
                              title={childFile().title}
                              fileType="file"
                            />
                          )}
                        </For>
                      </>
                    )}
                  </Show>
                </Loading>
              </div>
            </div>
          )}
        </Show>
      </div>
    </Loading>
  );
}
