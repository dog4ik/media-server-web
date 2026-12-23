import ChevronRight from "@lucide/solid/icons/chevron-right";
import type { ParentProps } from "solid-js";
import { cn } from "@/utils/cn";

type RowProps = {
  disabled?: boolean;
  onClick?: () => void;
  variant?: "default" | "destructive";
};

const rowClass =
  "flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors";

export function MenuRow(props: RowProps & ParentProps) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      class={cn(
        rowClass,
        "disabled:cursor-not-allowed disabled:opacity-50",
        props.variant === "destructive"
          ? "text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10"
          : "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground",
      )}
      onClick={props.onClick}
    >
      <span class="pointer-events-none flex w-full items-center gap-2">
        {props.children}
      </span>
    </button>
  );
}

type ExpandRowProps = {
  popoverTarget: string;
  onClick?: () => void;
};

export function ExpandRow(props: ExpandRowProps & ParentProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        props.onClick?.();
      }}
      popovertarget={props.popoverTarget}
      style={`
anchor-name: --${props.popoverTarget};
`}
      class={cn(
        rowClass,
        "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground justify-between",
      )}
    >
      <span class="pointer-events-none">{props.children}</span>
      <ChevronRight
        size={16}
        class="text-muted-foreground pointer-events-none"
      />
    </button>
  );
}
