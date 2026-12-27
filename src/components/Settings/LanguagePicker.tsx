import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";
import { capitalize } from "@/utils/formats";
import type { Schemas } from "@/utils/serverApi";

type Props = {
  onChange: (language: Schemas["Language"] | undefined) => void;
  value?: Schemas["Language"];
  placeholder?: string;
  label?: string;
};

export const LANGUAGE_LIST: Schemas["Language"][] = [
  "en",
  "es",
  "de",
  "fr",
  "ru",
  "ja",
  "sr",
];

export function LanguagePicker(props: Props) {
  return (
    <Select
      options={LANGUAGE_LIST}
      value={props.value ?? null}
      placeholder={props.placeholder}
      onChange={(l) => props.onChange(l ?? undefined)}
      itemComponent={(p) => (
        <SelectItem item={p.item}>{capitalize(p.item.rawValue)}</SelectItem>
      )}
    >
      <SelectTrigger
        aria-label={props.label}
        class="bg-background min-w-36 max-w-sm"
      >
        <SelectValue class="text-foreground">
          {props.value ? capitalize(props.value) : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent />
    </Select>
  );
}
