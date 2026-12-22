import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { money } from "@/lib/format";
import { PRICE_MAX, activeFilterCount, type HotelSearch } from "@/lib/search";

type Patch = Partial<HotelSearch>;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-b border-border py-5 last:border-b-0">
      <legend className="float-left mb-3 w-full text-sm font-semibold">{title}</legend>
      <div className="clear-both space-y-3">{children}</div>
    </fieldset>
  );
}

function Check({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox
        id={id}
        data-testid={id}
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}

export function Filters({
  search,
  onChange,
  onClear,
  idPrefix,
}: {
  search: HotelSearch;
  onChange: (patch: Patch) => void;
  onClear: () => void;
  /** Keeps ids unique when the filters render twice (sidebar and mobile sheet). */
  idPrefix: string;
}) {
  const [price, setPrice] = useState(search.maxPrice ?? PRICE_MAX);
  useEffect(() => setPrice(search.maxPrice ?? PRICE_MAX), [search.maxPrice]);
  const stars = search.stars ?? [];
  const count = activeFilterCount(search);

  return (
    <div data-testid={`${idPrefix}-filters`}>
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-base font-semibold tracking-normal">Filters</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={count === 0}
          data-testid={`${idPrefix}-clear-filters`}
        >
          Clear all
        </Button>
      </div>

      <Group title="Nightly price">
        <Slider
          aria-label="Maximum nightly price"
          data-testid={`${idPrefix}-filter-price`}
          min={80}
          max={PRICE_MAX}
          step={10}
          value={[price]}
          onValueChange={(value) => setPrice(value[0] ?? PRICE_MAX)}
          onValueCommit={(value) => {
            const next = value[0] ?? PRICE_MAX;
            onChange({ maxPrice: next >= PRICE_MAX ? undefined : next });
          }}
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {price >= PRICE_MAX ? "Any price" : `Up to ${money(price)} per night`}
        </p>
      </Group>

      <Group title="Star rating">
        {[5, 4, 3].map((value) => (
          <Check
            key={value}
            id={`${idPrefix}-filter-stars-${value}`}
            label={`${value} stars`}
            checked={stars.includes(value)}
            onChange={(checked) => {
              const next = checked ? [...stars, value] : stars.filter((s) => s !== value);
              onChange({ stars: next.length ? next.sort() : undefined });
            }}
          />
        ))}
      </Group>

      <Group title="Distance to office">
        <Select
          value={search.maxDistance === undefined ? "any" : String(search.maxDistance)}
          onValueChange={(value) =>
            onChange({ maxDistance: value === "any" ? undefined : Number(value) })
          }
        >
          <SelectTrigger
            aria-label="Distance to office"
            data-testid={`${idPrefix}-filter-distance`}
            className="bg-card"
          >
            <SelectValue>
              {search.maxDistance === undefined
                ? "Any distance"
                : `Within ${search.maxDistance} km`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any distance</SelectItem>
            <SelectItem value="1">Within 1 km</SelectItem>
            <SelectItem value="2">Within 2 km</SelectItem>
            <SelectItem value="5">Within 5 km</SelectItem>
          </SelectContent>
        </Select>
      </Group>

      <Group title="Rate and amenities">
        <Check
          id={`${idPrefix}-filter-breakfast`}
          label="Breakfast"
          checked={Boolean(search.breakfast)}
          onChange={(checked) => onChange({ breakfast: checked || undefined })}
        />
        <Check
          id={`${idPrefix}-filter-free-cancel`}
          label="Free cancellation"
          checked={Boolean(search.freeCancel)}
          onChange={(checked) => onChange({ freeCancel: checked || undefined })}
        />
        <Check
          id={`${idPrefix}-filter-gym`}
          label="Gym"
          checked={Boolean(search.gym)}
          onChange={(checked) => onChange({ gym: checked || undefined })}
        />
        <Check
          id={`${idPrefix}-filter-meeting`}
          label="Meeting rooms"
          checked={Boolean(search.meeting)}
          onChange={(checked) => onChange({ meeting: checked || undefined })}
        />
      </Group>
    </div>
  );
}
