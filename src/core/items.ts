// Option/item helpers shared by select-like components (no UI code).

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
}

export type ComboboxItem =
  | string
  | { value: string; label?: string; disabled?: boolean }
  | { group: string; items: ComboboxItem[] };

/** Normalizes strings / objects / groups into a flat option list. */
export function normalizeItems(
  items: ComboboxItem[],
  group?: string,
): ComboboxOption[] {
  return items.flatMap((item): ComboboxOption[] => {
    if (typeof item === "string") return [{ value: item, label: item, group }];
    if ("group" in item) return normalizeItems(item.items, item.group);
    return [
      {
        value: item.value,
        label: item.label ?? item.value,
        disabled: item.disabled,
        group,
      },
    ];
  });
}

/** Reads light-DOM `<option>` / `<optgroup>` children. */
export function optionsFromChildren(host: Element): ComboboxOption[] {
  const read = (o: HTMLOptionElement, group?: string): ComboboxOption => ({
    value: o.value,
    label: o.label || o.textContent?.trim() || o.value,
    disabled: o.disabled,
    group,
  });
  return Array.from(
    host.querySelectorAll(":scope > option, :scope > optgroup"),
  ).flatMap((el) =>
    el instanceof HTMLOptGroupElement
      ? Array.from(el.querySelectorAll("option"), (o) => read(o, el.label))
      : [read(el as HTMLOptionElement)],
  );
}
