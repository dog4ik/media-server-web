import { Show } from "solid-js";
import type { TorrentQueries } from "@/lib/torrentQuery";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/ui/dialog";
import type { Schemas } from "../../utils/serverApi";
import { TorrentDownloadSteps } from "../TorrentDownload";

type Props = {
  content_type: Schemas["ParentMediaType"];
  onClose: () => void;
  queries: TorrentQueries;
  open: boolean;
};

export default function DownloadTorrentModal(props: Props) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={(isOpen) => isOpen || props.onClose()}
    >
      {/* DialogContent is `grid content-start`, so a lone auto row collapses to content
          height and `h-full` children can't fill the modal; force the row to span it */}
      <DialogContent class="grid-rows-[minmax(0,1fr)] sm:h-3/4 sm:w-2/3">
        <div class="flex min-h-0 min-w-0 flex-col gap-4 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Download</DialogTitle>
          </DialogHeader>
          <Show when={props.open}>
            <TorrentDownloadSteps
              content_hint={{ content_type: props.content_type }}
              onClose={props.onClose}
              downloadQueries={props.queries}
            />
          </Show>
        </div>
      </DialogContent>
    </Dialog>
  );
}
