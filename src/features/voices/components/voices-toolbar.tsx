import { Search } from "lucide-react";
import { useQueryStates } from "nuqs";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { NativeSelect } from "@/components/ui/native-select";
import type { Recording } from "../data/voice-scoping";
import { voicesSearchParams } from "../lib/params";

const fields = [
  ["category", "Category", "All categories"],
  ["language", "Language", "All languages"],
  ["region", "Region", "All regions"],
] as const;

export function VoicesToolbar({ voices }: { voices: Recording[] }) {
  const [filters, setFilters] = useQueryStates(voicesSearchParams);

  return (
    <div role="search" className="grid grid-cols-2 items-end gap-3 text-sm font-medium @3xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
      <label className="grid min-w-0 gap-1.5">
        Search voices
        <InputGroup className="h-11 border-[#b7cbc5] bg-white shadow-none">
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput type="search" className="min-w-0 font-normal" placeholder="Try “calm”"
            value={filters.query} onChange={(e) => setFilters({ query: e.target.value })} />
        </InputGroup>
      </label>
      {fields.map(([key, label, all]) => {
        const options = [...new Set(voices.map((voice) => voice.labels[key]).filter(Boolean))].sort();
        return (
          <label key={key} className="grid min-w-0 gap-1.5 [&>div]:w-full [&>div]:min-w-0">
            {label}
            <NativeSelect className="h-11 truncate border-[#b7cbc5] bg-white font-normal shadow-none"
              value={filters[key]} onChange={(e) => setFilters({ [key]: e.target.value })}>
              <option value="">{all}</option>
              {options.map((value) => <option key={value}>{value}</option>)}
            </NativeSelect>
          </label>
        );
      })}
    </div>
  );
}
