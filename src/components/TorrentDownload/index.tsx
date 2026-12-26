import { createMemo, createSignal, Match, Show, Switch } from "solid-js";
import { useNotifications } from "@/context/NotificationContext";
import { torrentFilesIndex } from "@/lib/torrentContent";
import type { TorrentQueries } from "@/lib/torrentQuery";
import { Button } from "@/ui/button";
import { queryApi } from "@/utils/queryApi";
import { formatSize } from "../../utils/formats";
import { type Schemas, server } from "../../utils/serverApi";
import Step1 from "./Step1";
import Step2 from "./Step2";
import Step3 from "./Step3";

type StepLoadingProps = {
  currentStep: number;
};

function StepLoading(props: StepLoadingProps) {
  return (
    <div class="flex h-full w-full flex-col items-center justify-center gap-4">
      <span class="text-2xl">
        <Switch>
          <Match when={props.currentStep === 0}>
            Searching available torrents
          </Match>
          <Match when={props.currentStep === 1}>
            Resolving selected torrent
          </Match>
        </Switch>
      </span>
      <span class="loading loading-dots loading-lg"></span>
    </div>
  );
}

type Props = {
  onClose: () => void;
  downloadQueries: TorrentQueries;
  content_hint?: Schemas["DownloadContentHint"];
};

export function TorrentDownloadSteps(props: Props) {
  let [currentStep, setCurrentStep] = createSignal(0);
  let [selectedMagnetLink, setSelectedMagnetLink] = createSignal<string>();
  let [selectedFiles, setSelectedFiles] = createSignal<boolean[]>([]);
  let [outputLocation, setOutputLocation] = createSignal<string>();
  let notificator = useNotifications();

  let resolvedMagnetLink = queryApi.useQuery(
    "get",
    "/api/torrent/resolve_magnet_link",
    () => ({
      params: {
        query: {
          magnet_link: selectedMagnetLink()!,
          content_type: props.content_hint?.content_type,
        },
      },
    }),
    () => ({
      enabled: selectedMagnetLink() !== undefined,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }),
  );

  server.GET("/api/torrent/output_location", {}).then((res) => {
    let outputForContent = () => {
      if (props.content_hint?.content_type === "show") {
        return res.data?.show_location ?? undefined;
      }
      if (props.content_hint?.content_type === "movie") {
        return res.data?.movie_location ?? undefined;
      }
      return undefined;
    };
    outputLocation() || setOutputLocation(outputForContent());
  });

  function changeStep(newStep: number) {
    if (newStep <= 0) {
      setSelectedMagnetLink(undefined);
    }
    if (newStep <= 1) {
      setSelectedFiles([]);
    }
    setCurrentStep(newStep);
  }

  let filesIndex = createMemo(() => {
    let content = resolvedMagnetLink.latest();
    return content ? torrentFilesIndex(content) : undefined;
  });

  let enabledFiles = createMemo(() =>
    selectedFiles().reduce<number[]>((acc, enabled, idx) => {
      if (enabled) acc.push(idx);
      return acc;
    }, []),
  );

  async function handleFinish() {
    let r = await server.POST("/api/torrent/open", {
      body: {
        magnet_link: selectedMagnetLink()!,
        enabled_files: enabledFiles(),
        save_location: outputLocation()!,
      },
    });
    if (r.error) {
      notificator(`Failed to open torrent: ${r.error.message}`);
    } else {
      notificator("Created torrent download");
    }
    props.onClose();
  }

  return (
    <div class="flex min-h-0 w-full min-w-0 flex-1 flex-col items-center">
      <div class="min-h-0 w-full min-w-0 flex-1 overflow-y-auto">
        <Switch fallback={<StepLoading currentStep={currentStep()} />}>
          <Match when={currentStep() === 0}>
            <Step1
              downloadQueries={props.downloadQueries}
              contentHint={props.content_hint}
              onSelect={(magnet) => {
                setSelectedMagnetLink(magnet);
                setCurrentStep(1);
              }}
            />
          </Match>
          <Match when={currentStep() === 1 && resolvedMagnetLink.latest()}>
            {(content) => (
              <Step2 onFileSelect={setSelectedFiles} content={content()} />
            )}
          </Match>
          <Match when={currentStep() === 2 && resolvedMagnetLink.latest()}>
            {(content) => (
              <Step3
                content={content()}
                output={outputLocation()}
                onOutputSelect={setOutputLocation}
                selectedFiles={enabledFiles()}
              />
            )}
          </Match>
        </Switch>
      </div>
      <div class="absolute right-5 bottom-5 space-x-4">
        <Show when={currentStep() !== 0}>
          <Button onClick={() => changeStep(currentStep() - 1)}>Back</Button>
        </Show>
        <Show when={currentStep() === 0 && selectedMagnetLink()}>
          <Button onClick={() => changeStep(currentStep() + 1)}>Next</Button>
        </Show>
        <Show when={currentStep() === 1}>
          <Show
            when={selectedFiles().length}
            fallback={
              <Button disabled class="opacity-100">
                Select at least 1 file to continue
              </Button>
            }
          >
            <Button onClick={() => changeStep(currentStep() + 1)}>
              Selected{" "}
              {formatSize(
                enabledFiles().reduce(
                  (acc, idx) => acc + (filesIndex()?.get(idx)?.size ?? 0),
                  0,
                ),
              )}{" "}
              ({enabledFiles().length}{" "}
              {enabledFiles().length === 1 ? "File" : "Files"})
            </Button>
          </Show>
        </Show>
        <Show when={currentStep() === 2}>
          <Button disabled={!outputLocation()} onClick={handleFinish}>
            Finish
          </Button>
        </Show>
      </div>
    </div>
  );
}
