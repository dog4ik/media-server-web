import { Link } from "@tanstack/solid-router";
import type { Schemas } from "@/utils/serverApi";

type Props = { contentType: Schemas["ParentMediaType"] };

export default function AddFoldersHelp(props: Props) {
  return (
    <div class="flex w-full flex-col items-center justify-center gap-4">
      <span class="text-2xl">
        Add{" "}
        <Link
          class="text-2xl capitalize underline"
          to="/settings"
          hash={`${props.contentType}_folders`}
          resetScroll={false}
        >
          {props.contentType} Directories
        </Link>
      </span>
    </div>
  );
}
