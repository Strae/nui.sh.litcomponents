import { css, html, nothing, type TemplateResult } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../button/button";
import "../json-input/json-input";
import "../number-input/number-input";
import "../select/select";
import "../switch/switch";
import "../text-input/text-input";
import "../token-field/token-field";
import type { NlcTokenNode } from "../token-picker/picker-model";
import {
  fieldKind,
  itemTitle,
  missingKeys,
  moveItem,
  newItem,
  propertiesOf,
  renameKey,
  withItem,
  withKey,
  type SchemaNode,
} from "./model";

export { fieldKind, type SchemaFieldKind } from "./model";

/** Detail of `nlc-schema-change`. */
export interface NlcSchemaChange {
  value: unknown;
}

/** Deeper than this, a value is edited as JSON. */
const MAX_DEPTH = 4;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/**
 * A value described by a JSON Schema, edited as form fields instead of JSON: an object is one field per property (keys
 * the schema does not know are kept), a map of free keys is key → value rows, a list of objects is a card per item (add,
 * move, remove), a list of texts is a multi-select (choices from `enum`, from the `x-tree` tree, or free), a text with
 * `enum` a select, a text with `x-tree` is picked from that tree (`trees`), numbers and booleans their controls.
 * What the form cannot show (no shape, compositions, objects without properties, deeper than 4 levels) is a JSON
 * field with its schema. Labels come from `title` (else the key), helpers from `description` and `examples`.
 *
 * Properties: `schema`, `value`, `trees` (`Record<name, NlcTokenNode[]>`, as `nlc-json-input`), `label`, `disabled`.
 *
 * @fires nlc-schema-change - `detail: { value }` (`undefined` when nothing is left)
 * @csspart root / item / item-head
 */
export class nlcSchemaForm extends nlcElement {
  static override styles = [
    base,
    css`
      :host {
        display: block;
      }
      .root,
      .group,
      .list {
        display: grid;
        gap: var(--nlc-space-sm, 0.75rem);
      }
      .group.nested {
        padding-inline-start: var(--nlc-space-sm, 0.75rem);
        border-inline-start: 2px solid var(--nlc-color-border, #dee2e6);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
        gap: var(--nlc-space-sm, 0.75rem);
        align-items: start;
      }
      .wide {
        grid-column: 1 / -1;
      }
      .title {
        font-size: var(--nlc-font-size-sm, 0.875rem);
        font-weight: var(--nlc-font-weight-medium, 500);
      }
      .hint {
        font-size: var(--nlc-font-size-xs, 0.75rem);
        color: var(--nlc-color-text-muted, #868e96);
      }
      .missing {
        font-size: var(--nlc-font-size-xs, 0.75rem);
        color: var(--nlc-color-danger, #e03131);
      }
      .item {
        display: grid;
        gap: var(--nlc-space-xs, 0.5rem);
        padding: var(--nlc-space-sm, 0.75rem);
        border: 1px solid var(--nlc-color-border, #dee2e6);
        border-radius: var(--nlc-radius-sm, 0.25rem);
      }
      .item-head,
      .kv {
        display: flex;
        gap: var(--nlc-space-xs, 0.5rem);
        align-items: end;
      }
      .item-head .grow,
      .kv > :first-child,
      .kv > :nth-child(2) {
        flex: 1;
      }
    `,
  ];

  static override properties = {
    schema: { attribute: false },
    value: { attribute: false },
    trees: { attribute: false },
    label: {},
    disabled: { type: Boolean, reflect: true },
  };

  declare schema: SchemaNode | undefined;
  declare value: unknown;
  declare trees: Record<string, NlcTokenNode[]>;
  declare label: string;
  declare disabled: boolean;

  constructor() {
    super();
    this.trees = {};
    this.label = "";
    this.disabled = false;
  }

  #emit(value: unknown) {
    this.value = value;
    this.dispatchEvent(
      new CustomEvent<NlcSchemaChange>("nlc-schema-change", {
        detail: { value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #helper(schema: SchemaNode): string {
    const parts: string[] = [];
    if (typeof schema.description === "string") parts.push(schema.description);
    if (Array.isArray(schema.examples) && schema.examples.length)
      parts.push(
        `${str("schemaExample")}: ${schema.examples.map(String).join(", ")}`,
      );
    return parts.join(" — ");
  }

  #label(schema: SchemaNode, key: string): string {
    return typeof schema.title === "string" && schema.title
      ? schema.title
      : key;
  }

  /** One value: the control of its kind. */
  #node(
    schema: SchemaNode,
    value: unknown,
    set: (v: unknown) => void,
    label: string,
    required: boolean,
    depth: number,
  ): TemplateResult {
    const kind = depth > MAX_DEPTH ? "json" : fieldKind(schema);
    const helper = this.#helper(schema);
    const placeholder =
      Array.isArray(schema.examples) && schema.examples.length
        ? String(schema.examples[0])
        : "";
    switch (kind) {
      case "object": {
        const props = propertiesOf(schema);
        const v = isObj(value) ? value : {};
        const missing = missingKeys(schema, value);
        return html`<div
          class="group ${depth ? "nested" : ""}"
          data-schema-object=${label}
        >
          ${depth && label ? html`<span class="title">${label}${required ? " *" : ""}</span>` : nothing}
          ${helper && depth ? html`<span class="hint">${helper}</span>` : nothing}
          <div class="grid">
            ${props.map((p) => {
              const k = fieldKind(p.schema);
              const wide =
                k === "object" ||
                k === "rows" ||
                k === "map" ||
                k === "json" ||
                k === "tags";
              return html`<div
                class=${wide ? "wide" : ""}
                data-schema-key=${p.key}
              >
                ${this.#node(p.schema, v[p.key], (x) => set(withKey(v, p.key, x)), this.#label(p.schema, p.key), p.required, depth + 1)}
              </div>`;
            })}
          </div>
          ${
            missing.length && Object.keys(v).length
              ? html`<span class="missing"
                  >${str("schemaMissing").replace("{keys}", missing.join(", "))}</span
                >`
              : nothing
          }
        </div>`;
      }
      case "map": {
        const v = isObj(value) ? value : {};
        const item = schema.additionalProperties as SchemaNode;
        return html`<div
          class="group ${depth ? "nested" : ""}"
          data-schema-map=${label}
        >
          ${label ? html`<span class="title">${label}${required ? " *" : ""}</span>` : nothing}
          ${helper ? html`<span class="hint">${helper}</span>` : nothing}
          ${Object.entries(v).map(
            ([k, x]) =>
              html`<div class="kv">
                <nlc-text-input
                  .label=${str("schemaKey")}
                  .value=${k}
                  ?disabled=${this.disabled}
                  @change=${(e: Event) => set(renameKey(v, k, (e.target as HTMLInputElement).value.trim()))}
                ></nlc-text-input>
                <div>
                  ${this.#node(item, x, (nx) => set(withKey(v, k, nx ?? "")), str("schemaValue"), false, depth + 1)}
                </div>
                ${
                  this.disabled
                    ? nothing
                    : html`<nlc-button
                        size="xs"
                        variant="subtle"
                        color="danger"
                        aria-label=${str("schemaRemove")}
                        @click=${() => set(withKey(v, k, undefined))}
                        >×</nlc-button
                      >`
                }
              </div>`,
          )}
          ${
            this.disabled
              ? nothing
              : html`<div>
                  <nlc-button
                    size="xs"
                    variant="default"
                    data-schema-add=${label}
                    @click=${() => {
                      let n = 1;
                      while (`key${n}` in v) n++;
                      set({ ...v, [`key${n}`]: "" });
                    }}
                    >+ ${str("schemaAdd")}</nlc-button
                  >
                </div>`
          }
        </div>`;
      }
      case "rows": {
        const list = Array.isArray(value) ? value : [];
        const items = schema.items as SchemaNode;
        return html`<div class="list" data-schema-rows=${label}>
          ${label ? html`<span class="title">${label}${required ? " *" : ""}</span>` : nothing}
          ${helper ? html`<span class="hint">${helper}</span>` : nothing}
          ${list.map(
            (x, i) =>
              html`<div class="item" part="item" data-schema-item=${i}>
                <div class="item-head" part="item-head">
                  <span class="grow title">${itemTitle(x, i)}</span>
                  ${
                    this.disabled
                      ? nothing
                      : html`<nlc-button
                            size="xs"
                            variant="subtle"
                            aria-label=${str("schemaUp")}
                            ?disabled=${i === 0}
                            @click=${() => set(moveItem(list, i, i - 1))}
                            >↑</nlc-button
                          ><nlc-button
                            size="xs"
                            variant="subtle"
                            aria-label=${str("schemaDown")}
                            ?disabled=${i === list.length - 1}
                            @click=${() => set(moveItem(list, i, i + 1))}
                            >↓</nlc-button
                          ><nlc-button
                            size="xs"
                            variant="subtle"
                            color="danger"
                            aria-label=${str("schemaRemove")}
                            @click=${() => set(withItem(list, i, undefined))}
                            >${str("schemaRemove")}</nlc-button
                          >`
                  }
                </div>
                ${this.#node(items, x, (nx) => set(withItem(list, i, nx ?? {})), "", false, depth + 1)}
              </div>`,
          )}
          ${
            this.disabled
              ? nothing
              : html`<div>
                  <nlc-button
                    size="xs"
                    variant="default"
                    data-schema-add=${label}
                    @click=${() => set([...list, newItem(items)])}
                    >+ ${str("schemaAdd")}</nlc-button
                  >
                </div>`
          }
        </div>`;
      }
      case "tags": {
        const items = (schema.items ?? {}) as SchemaNode;
        const list = (Array.isArray(value) ? value : []).filter(
          (x): x is string => typeof x === "string",
        );
        const tree =
          typeof items["x-tree"] === "string"
            ? this.trees[items["x-tree"]]
            : undefined;
        if (tree)
          return html`<nlc-token-field
            mode="list"
            .label=${label}
            .helper=${helper}
            ?required=${required}
            .tree=${tree}
            .values=${list}
            ?disabled=${this.disabled}
            @change=${(e: Event) => set((e.target as HTMLElement & { values: string[] }).values)}
          ></nlc-token-field>`;
        const choices = Array.isArray(items.enum)
          ? (items.enum as string[])
          : [];
        return html`<nlc-select
          multiple
          searchable
          ?creatable=${!choices.length}
          .label=${label}
          .helper=${helper || (choices.length ? "" : str("schemaTagsHelp"))}
          ?required=${required}
          .data=${[...new Set([...choices, ...list])]}
          .value=${list}
          ?disabled=${this.disabled}
          @change=${(e: Event) => {
            const x = (e.target as HTMLInputElement & { value: unknown }).value;
            set(
              Array.isArray(x)
                ? x.filter((y): y is string => typeof y === "string" && !!y)
                : [],
            );
          }}
        ></nlc-select>`;
      }
      case "enum": {
        const current = typeof value === "string" ? value : "";
        const choices = (schema.enum as string[]) ?? [];
        return html`<nlc-select
          clearable
          .label=${label}
          .helper=${helper}
          ?required=${required}
          .data=${[...new Set([...choices, current].filter(Boolean))]}
          .value=${current}
          ?disabled=${this.disabled}
          @change=${(e: Event) => set((e.target as HTMLInputElement).value || undefined)}
        ></nlc-select>`;
      }
      case "tree": {
        const tree = this.trees[String(schema["x-tree"])] ?? [];
        return html`<nlc-token-field
          mode="path"
          strict
          .label=${label}
          .helper=${helper}
          ?required=${required}
          .tree=${tree}
          .value=${typeof value === "string" ? value : ""}
          ?disabled=${this.disabled}
          @change=${(e: Event) => set((e.target as HTMLInputElement).value || undefined)}
        ></nlc-token-field>`;
      }
      case "number":
      case "integer":
        return html`<nlc-number-input
          .label=${label}
          .helper=${helper}
          ?required=${required}
          .precision=${kind === "integer" ? 0 : undefined}
          .value=${typeof value === "number" ? String(value) : ""}
          ?disabled=${this.disabled}
          @change=${(e: Event) => {
            const t = String((e.target as HTMLInputElement).value ?? "").trim();
            set(t === "" ? undefined : Number(t));
          }}
        ></nlc-number-input>`;
      case "boolean":
        return html`<nlc-switch
          .label=${label}
          .helper=${helper}
          .checked=${value === true}
          ?disabled=${this.disabled}
          @change=${(e: Event) => set((e.target as HTMLInputElement).checked ? true : undefined)}
        ></nlc-switch>`;
      case "text":
        return html`<nlc-text-input
          .label=${label}
          .helper=${helper}
          .placeholder=${placeholder}
          ?required=${required}
          .value=${typeof value === "string" ? value : ""}
          ?disabled=${this.disabled}
          @input=${(e: Event) => set((e.target as HTMLInputElement).value || undefined)}
        ></nlc-text-input>`;
      default:
        return html`<nlc-json-input
          nullable
          .label=${label}
          .helper=${helper}
          .schema=${schema}
          .trees=${this.trees}
          .jsonValue=${value ?? null}
          ?disabled=${this.disabled}
          @nlc-json-change=${(
            e: CustomEvent<{ valid: boolean; value?: unknown }>,
          ) => {
            e.stopPropagation();
            if (e.detail.valid) set(e.detail.value ?? undefined);
          }}
        ></nlc-json-input>`;
    }
  }

  override render() {
    const schema = this.schema ?? {};
    return html`<div class="root" part="root">
      ${this.label && fieldKind(schema) === "object" ? html`<span class="title">${this.label}</span>` : nothing}
      ${this.#node(schema, this.value, (v) => this.#emit(v), fieldKind(schema) === "object" ? "" : this.label, false, 0)}
    </div>`;
  }
}

define("nlc-schema-form", nlcSchemaForm);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-schema-form": nlcSchemaForm;
  }
}
