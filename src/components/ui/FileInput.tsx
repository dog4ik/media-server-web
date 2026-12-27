import Folder from "@lucide/solid/icons/folder";
import Pen from "@lucide/solid/icons/pen";
import Plus from "@lucide/solid/icons/plus";
import { createSignal, type ParentProps, Show } from "solid-js";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/ui/dialog";
import { FilePicker } from "../FilePicker";

type FileInputProps = {
  value?: string;
  directory?: boolean;
  onChange: (val: string) => void;
};

function PickerDialog(props: ParentProps<FileInputProps>) {
  const [open, setOpen] = createSignal(false);

  function submit(path: string) {
    setOpen(false);
    props.onChange(path);
  }

  return (
    <Dialog onOpenChange={setOpen} open={open()}>
      {props.children}
      <DialogPortal>
        <DialogContent role="dialog">
          <DialogHeader>
            <DialogTitle>
              <Show when={props.directory} fallback="Select file">
                Select directory
              </Show>
            </DialogTitle>
          </DialogHeader>
          <FilePicker
            onSubmit={submit}
            disallowFiles={props.directory}
            initialDir={props.value}
          />
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

export function AddDirectory(props: { onAdd: (path: string) => void }) {
  return (
    <PickerDialog directory onChange={props.onAdd}>
      <DialogTrigger as={Button} variant="outline" size="sm">
        <Plus /> Add directory
      </DialogTrigger>
    </PickerDialog>
  );
}

export default function FileInput(props: FileInputProps) {
  return (
    <div class="bg-background flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border py-1 pl-3 text-sm">
      <Show when={props.directory}>
        <Folder class="text-muted-foreground size-4 shrink-0" />
      </Show>
      <span class="flex-1 truncate font-mono text-xs" title={props.value}>
        {props.value}
      </span>
      <PickerDialog {...props}>
        <DialogTrigger
          as={Button}
          aria-label={`Edit ${props.value}`}
          class="text-muted-foreground"
          size="icon-sm"
          variant="ghost"
        >
          <Pen size="1em" />
        </DialogTrigger>
      </PickerDialog>
    </div>
  );
}
