import type { ColumnVisibilityState } from "@/lib/solidTable";
import tracing from "./tracing";

export class PersistentTableState {
  constructor(private key: string) {}
  private storageKey() {
    return `${this.key}_table_visibility`;
  }

  saveVisibilityState(visibilityState: ColumnVisibilityState) {
    let visibleKeys = Object.entries(visibilityState)
      .filter(([_, v]) => !v)
      .map(([key]) => key);
    tracing.debug(
      { key: this.storageKey(), visibility: visibleKeys },
      "Saving column visibility to local storage",
    );
    localStorage.setItem(this.storageKey(), JSON.stringify(visibleKeys));
  }

  loadVisibilityState(): ColumnVisibilityState | undefined {
    try {
      let json = JSON.parse(localStorage.getItem(this.storageKey()) ?? "");
      if (Array.isArray(json)) {
        let out: ColumnVisibilityState = {};
        for (const value of json) {
          if (typeof value === "string") {
            out[value] = false;
          }
        }
        tracing.debug(
          { key: this.storageKey(), out },
          "Loaded persistent storage visibility",
        );
        return out;
      }
    } catch {}
    tracing.debug(
      { key: this.storageKey() },
      "Persintant storage vibility was not loaded",
    );
  }
}
