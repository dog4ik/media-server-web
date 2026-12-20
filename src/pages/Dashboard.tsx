import { Errored } from "solid-js";
import { errorBoundaryFallback } from "@/components/Error";
import Activity from "../components/Dashboard";

export default function Dashboard() {
  return (
    <Errored fallback={errorBoundaryFallback("Failed to load activity")}>
      <Activity />
    </Errored>
  );
}
