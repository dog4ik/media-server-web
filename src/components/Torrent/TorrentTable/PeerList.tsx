import { createMemo, createSignal, For, Show } from "solid-js";
import {
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  createTable,
  filterFns,
  flexRender,
  rowSelectionFeature,
  rowSortingFeature,
  type SortingState,
  sortFns,
  tableFeatures,
} from "@/lib/solidTable";
import { Badge } from "@/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/table";
import { TextField, TextFieldInput } from "@/ui/textfield";
import { formatSize } from "@/utils/formats";
import { PersistentTableState } from "@/utils/persistent_table_state";
import type { Schemas } from "@/utils/serverApi";
import { TableColumnHeader } from "./ColumnHeader";
import { PaginationFooter } from "./TableFooter";

const peerFeatures = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  rowSelectionFeature,
  columnFilteringFeature,
  sortFns,
  filterFns,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
});

type Props = {
  peers: Schemas["StatePeer"][];
};

function Status(props: { status: Schemas["Status"] }) {
  return (
    <div class="flex w-25 items-center gap-2">
      <Show
        when={props.status.choked}
        fallback={
          <Badge title="Unchoked" class="bg-green-400 transition-colors">
            C
          </Badge>
        }
      >
        <Badge title="Choked" class="bg-red-400 transition-colors">
          C
        </Badge>
      </Show>
      <Show
        when={props.status.interested}
        fallback={
          <Badge title="Uninterested" class="bg-red-400 transition-colors">
            I
          </Badge>
        }
      >
        <Badge title="Interested" class="bg-green-400 transition-colors">
          I
        </Badge>
      </Show>
    </div>
  );
}

const COLUMNS: ColumnDef<typeof peerFeatures, Schemas["StatePeer"]>[] = [
  {
    accessorKey: "addr",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Address" />
    ),
    cell: (props) => (
      <div class="flex space-x-2">
        <span class="max-w-62.5 truncate font-medium">
          {props.row.getValue("addr")}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "client_name",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Client name" />
    ),
    cell: (props) => (
      <div class="flex space-x-2">
        <span class="max-w-62.5 truncate font-medium">
          {props.row.getValue("client_name")}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "downloaded",
    id: "total downloaded",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Total downloaded" />
    ),
    cell: (props) => (
      <div class="flex w-25 items-center">
        <span class="text-center">
          {formatSize(props.row.original.downloaded)}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "download_speed",
    id: "download speed",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Download speed" />
    ),
    cell: (props) => (
      <div class="flex w-25 items-center">
        <span class="text-center">
          {formatSize(props.row.original.download_speed)}/s
        </span>
      </div>
    ),
  },
  {
    accessorKey: "uploaded",
    id: "total uploaded",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Total uploaded" />
    ),
    cell: (props) => (
      <div class="flex w-25 items-center">
        <span class="text-center">
          {formatSize(props.row.original.uploaded)}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "upload_speed",
    id: "upload speed",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Upload speed" />
    ),
    cell: (props) => (
      <div class="flex w-25 items-center">
        <span class="text-center">
          {formatSize(props.row.original.upload_speed)}/s
        </span>
      </div>
    ),
  },
  {
    accessorKey: "in_status",
    header: (props) => (
      <TableColumnHeader column={props.column} title="In status" />
    ),
    cell: (props) => <Status status={props.row.original.in_status} />,
  },
  {
    accessorKey: "out_status",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Out status" />
    ),
    cell: (props) => <Status status={props.row.original.out_status} />,
  },
  {
    accessorKey: "interested_amount",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Interested count" />
    ),
    cell: (props) => <span>{props.row.original.interested_amount}</span>,
  },
  {
    accessorKey: "pending_blocks_amount",
    header: (props) => (
      <TableColumnHeader column={props.column} title="Pending block count" />
    ),
    cell: (props) => <span>{props.row.original.pending_blocks_amount}</span>,
  },
];

export function PeerList(props: Props) {
  let persistentTableState = new PersistentTableState("peers");
  const data = createMemo(() => props.peers);
  const [rowSelection, setRowSelection] = createSignal({});
  const [columnVisibility, setColumnVisibility] =
    createSignal<ColumnVisibilityState>(
      persistentTableState.loadVisibilityState() ?? {},
    );
  const [columnFilters, setColumnFilters] = createSignal<ColumnFiltersState>(
    [],
  );
  const [sorting, setSorting] = createSignal<SortingState>([]);

  const table = createTable({
    features: peerFeatures,
    get data() {
      return data();
    },
    columns: COLUMNS,
    state: {
      get sorting() {
        return sorting();
      },
      get columnVisibility() {
        return columnVisibility();
      },
      get rowSelection() {
        return rowSelection();
      },
      get columnFilters() {
        return columnFilters();
      },
    },
    enableRowSelection: false,
    enableMultiRowSelection: false,
    enableMultiSort: false,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: (update) => {
      const next =
        typeof update === "function" ? update(columnVisibility()) : update;
      setColumnVisibility(next);
      persistentTableState.saveVisibilityState(next);
    },
  });

  return (
    <div class="w-full space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <TextField>
            <TextFieldInput
              type="text"
              placeholder="Filter ip..."
              class="h-8"
              value={
                (table.getColumn("addr")?.getFilterValue() as string) ?? ""
              }
              onInput={(e) =>
                table.getColumn("addr")?.setFilterValue(e.currentTarget.value)
              }
            />
          </TextField>
        </div>
      </div>
      <div class="rounded-md border">
        <Table>
          <TableHeader>
            <For each={table.getHeaderGroups()}>
              {(headerGroup) => (
                <TableRow>
                  <For each={headerGroup.headers}>
                    {(header) => {
                      return (
                        <TableHead>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </TableHead>
                      );
                    }}
                  </For>
                </TableRow>
              )}
            </For>
          </TableHeader>
          <TableBody>
            <Show
              when={table.getRowModel().rows?.length}
              fallback={
                <TableRow>
                  <TableCell colspan={COLUMNS.length} class="h-24 text-center">
                    No peers
                  </TableCell>
                </TableRow>
              }
            >
              <For each={table.getRowModel().rows}>
                {(row) => (
                  <TableRow data-state={row.getIsSelected() && "selected"}>
                    <For each={row.getVisibleCells()}>
                      {(cell) => (
                        <TableCell>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      )}
                    </For>
                  </TableRow>
                )}
              </For>
            </Show>
          </TableBody>
        </Table>
      </div>
      <PaginationFooter table={table} />
    </div>
  );
}
