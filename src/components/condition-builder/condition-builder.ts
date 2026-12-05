import ConditionBuilderScss from "./condition-builder.scss?inline";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { str, type NlcStrings } from "../../core/strings";
import {
  CONDITION_FNS,
  CONDITION_MAX_DEPTH,
  CONDITION_OPS,
  NUMBER_FNS,
  OPS_WITHOUT_VALUE,
  OPS_WITH_LIST,
  OPS_WITH_REF,
  buildCondition,
  checkRow,
  isGroup,
  newGroup,
  newRow,
  parseCondition,
  withOp,
  type ConditionFn,
  type ConditionGroup,
  type ConditionNode,
  type ConditionOp,
  type ConditionRow,
  type ConditionValue,
} from "../../core/condition";
import type { NlcTokenNode } from "../token-field/token-field";
import "../alert/alert";
import "../autocomplete/autocomplete";
import "../button/button";
import "../code/code";
import "../number-input/number-input";
import "../select/select";
import "../text/text";
import "../text-input/text-input";
import "../token-field/token-field";

/** A value the condition may check: a path, with an optional readable name. */
export interface NlcConditionField {
  path: string;
  label?: string;
}

/** Detail of `nlc-value-change`: the condition text, `undefined` when it is empty or incomplete. */
export interface NlcConditionChange {
  value: string | undefined;
}

/** The overridable texts of the builder: the `cond*` keys of `NlcStrings`. */
export type NlcConditionLabels = Partial<
  Pick<NlcStrings, Extract<keyof NlcStrings, `cond${string}`>>
>;

const valueOf = (event: Event) =>
  (event.target as HTMLInputElement & { value: unknown }).value;

type Kind = "text" | "number" | "bool";

const kindOf = (value: unknown): Kind =>
  typeof value === "number"
    ? "number"
    : typeof value === "boolean"
      ? "bool"
      : "text";

const OP_KEYS: Record<ConditionOp, keyof NlcStrings> = {
  eq: "condOpEq",
  ne: "condOpNe",
  gt: "condOpGt",
  gte: "condOpGte",
  lt: "condOpLt",
  lte: "condOpLte",
  in: "condOpIn",
  notIn: "condOpNotIn",
  contains: "condOpContains",
  exists: "condOpExists",
  empty: "condOpEmpty",
};

const ERR_KEYS: Record<string, keyof NlcStrings> = {
  path: "condErrPath",
  value: "condErrValue",
  values: "condErrValues",
  number: "condErrNumber",
  ref: "condErrRef",
  fn: "condErrFn",
};

const FN_KEYS: Record<ConditionFn, keyof NlcStrings> = {
  count: "condFnCount",
  length: "condFnLength",
  sum: "condFnSum",
  max: "condFnMax",
  min: "condFnMin",
  number: "condFnNumber",
  string: "condFnString",
  lowercase: "condFnLowercase",
  uppercase: "condFnUppercase",
  trim: "condFnTrim",
};

const FN_OPS: readonly ConditionOp[] = ["eq", "ne", "gt", "gte", "lt", "lte"];

/** The group with the node at `path` (indexes) replaced; `null` removes it, and a nested group left empty goes too. */
function replaceAt(
  group: ConditionGroup,
  path: readonly number[],
  node: ConditionNode | null,
): ConditionGroup {
  const [head, ...rest] = path;
  if (head === undefined) return node && isGroup(node) ? node : group;
  const rows: ConditionNode[] = [];
  group.rows.forEach((child, i) => {
    if (i !== head) {
      rows.push(child);
      return;
    }
    if (!rest.length) {
      if (node) rows.push(node);
      return;
    }
    if (!isGroup(child)) {
      rows.push(child);
      return;
    }
    const next = replaceAt(child, rest, node);
    if (next.rows.length) rows.push(next);
  });
  return { ...group, rows };
}

/**
 * Guided editor of a bare condition (JSONata): rows of data to check, operator and value, joined by "all" or "any",
 * chosen from lists, with the generated text shown below. Rows may be grouped (a nested "all"/"any", written in
 * parentheses, up to three levels), compare with other data picked from the tree instead of a typed value, and apply
 * a common function to the data first (how many, sum, length, lower case…). A row cannot be written wrong: the operators offer only what
 * makes sense for the type of the data, a number operator takes a number, the data is picked from `tree` (an
 * `nlc-token-field` in path mode) or from `fields`, and an incomplete condition emits an empty value, so the field
 * reads as missing. A text the builder does not know stays as text until the author restarts it; the author may also
 * switch to the text at any time.
 *
 * Generic on purpose (`fields`, `tree`, `value`, no product data): it serves workflow conditions, entity-type rules,
 * ACL conditions and hook guards. The pure reading and writing of the text is in `core/condition`.
 *
 * Attributes and properties: `label`, `helper`, `error`, `value` (the condition text), `fields`
 * (`{ path, label? }[]`), `tree` (`NlcTokenNode[]`, the data as segments with type and choices), `readonly`,
 * `required`, `labels` (overrides of the `cond*` texts for this instance).
 * Texts: `str()` keys `cond*`.
 *
 * Subclasses may override `renderTextMode()` (the editor shown when the condition is kept as text) and `emitValue()`.
 *
 * @fires nlc-value-change - `detail: { value }` the condition (`undefined` when empty or incomplete)
 */
export class nlcConditionBuilder extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(ConditionBuilderScss)];

  static override properties = {
    label: {},
    helper: {},
    error: {},
    value: {},
    fields: { attribute: false },
    tree: { attribute: false },
    labels: { attribute: false },
    readonly: { type: Boolean },
    required: { type: Boolean },
    _group: { state: true },
    _text: { state: true },
  };

  declare label: string;
  declare helper: string;
  declare error: string;
  declare value: string | undefined;
  declare fields: NlcConditionField[];
  /** The data as a tree: with it the data is picked level by level and the operators follow its type. */
  declare tree: NlcTokenNode[];
  declare labels: NlcConditionLabels;
  declare readonly: boolean;
  declare required: boolean;
  declare _group: ConditionGroup;
  /** Text mode: the author asked for it, or the text is not one the builder knows. */
  declare _text: boolean;

  /** The last value emitted, to tell a change made by the host from the builder's own. */
  protected emitted: string | undefined = "\u0000";

  constructor() {
    super();
    this.label = this.helper = this.error = "";
    this.fields = [];
    this.tree = [];
    this.labels = {};
    this.readonly = this.required = false;
    this._group = { join: "and", rows: [] };
    this._text = false;
  }

  /** A text of the builder: the instance override, else the default `str()`. */
  protected text(key: keyof NlcStrings): string {
    return (this.labels as Partial<NlcStrings>)[key] ?? str(key);
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has("value") && this.value !== this.emitted) {
      const parsed = parseCondition(this.value ?? "");
      if (parsed) {
        this._group = parsed;
        this._text = false;
      } else {
        this._text = true;
      }
      this.emitted = this.value;
    }
  }

  /** Records and announces a new condition text (`undefined`: empty or incomplete). */
  protected emitValue(text: string | undefined) {
    this.emitted = text;
    this.value = text;
    this.emit<NlcConditionChange>("nlc-value-change", { value: text });
  }

  #emit() {
    this.emitValue(buildCondition(this._group) || undefined);
  }

  #update(group: ConditionGroup) {
    this._group = group;
    this.#emit();
  }

  #setAt(path: readonly number[], node: ConditionNode | null) {
    this.#update(replaceAt(this._group, path, node));
  }

  /** True when the text is not empty and the builder cannot read it. */
  protected isUnknown(): boolean {
    return this._text && !!this.value?.trim() && !parseCondition(this.value);
  }

  /** The type of what a row compares: the result of its function, else the type of its data in the tree. */
  #typeOf(row: ConditionRow): string | undefined {
    if (row.fn) return NUMBER_FNS.includes(row.fn) ? "number" : "text";
    return this.#nodeOf(row)?.value;
  }

  /** The operators a row may use: those of its type, only comparisons with a function. */
  #rowOps(row: ConditionRow): readonly ConditionOp[] {
    const ops = this.#opsFor(this.#typeOf(row));
    return row.fn ? ops.filter((op) => FN_OPS.includes(op)) : ops;
  }

  /** The node a row's path reaches in the tree (its type and, for a choice, its values). */
  #nodeOf(row: { path: string }): NlcTokenNode | undefined {
    if (!this.tree.length || !row.path) return undefined;
    let level: readonly NlcTokenNode[] | undefined = this.tree;
    let node: NlcTokenNode | undefined;
    for (const segment of row.path.split(".")) {
      node = level?.find((n) => n.key === segment);
      if (!node) return undefined;
      level = node.children?.();
    }
    return node;
  }

  /** The operators that make sense for the type of the data; all of them when the type is not known. */
  #opsFor(type: string | undefined): readonly ConditionOp[] {
    switch (type) {
      case "number":
        return [
          "eq",
          "ne",
          "gt",
          "gte",
          "lt",
          "lte",
          "in",
          "notIn",
          "exists",
          "empty",
        ];
      case "date":
        return ["eq", "ne", "gt", "gte", "lt", "lte", "exists", "empty"];
      case "bool":
        return ["eq", "ne", "exists", "empty"];
      case "choice":
        return ["eq", "ne", "in", "notIn", "exists", "empty"];
      case "record":
      case "list":
        return ["exists", "empty"];
      case "text":
        return ["eq", "ne", "in", "notIn", "contains", "exists", "empty"];
      default:
        return CONDITION_OPS;
    }
  }

  /** A row after its path changed: an operator the new type does not allow goes back to "equals". */
  #withPath(row: ConditionRow, path: string): ConditionRow {
    const next = { ...row, path };
    const type = this.#typeOf(next);
    if (this.#rowOps(next).includes(next.op)) return next;
    return {
      path,
      op: "eq",
      value: type === "bool" ? true : type === "number" ? undefined : "",
      ...(row.fn ? { fn: row.fn } : {}),
    };
  }

  /** The function select: none, or one of `CONDITION_FNS` (the operators then follow its result). */
  #fnSelect(row: ConditionRow, path: readonly number[]) {
    return html`<nlc-select
      class="fncell"
      data-cond-fn
      clearable
      .label=${this.text("condFn")}
      .placeholder=${this.text("condFnNone")}
      .data=${CONDITION_FNS.map((fn) => ({ value: fn, label: this.text(FN_KEYS[fn]) }))}
      .value=${row.fn ?? ""}
      ?disabled=${this.readonly}
      @change=${(event: Event) => {
        const fn = String(valueOf(event) ?? "") as ConditionFn | "";
        const next: ConditionRow = { ...row };
        if (fn) next.fn = fn;
        else delete next.fn;
        // a function compares: the operator and the value follow its result
        const ops = this.#rowOps(next);
        this.#setAt(
          path,
          ops.includes(next.op) ? next : withOp(next, ops[0] ?? "eq"),
        );
      }}
    ></nlc-select>`;
  }

  /** Compare with other data: the path of the right side, picked from the tree. */
  #refInput(row: ConditionRow, path: readonly number[]) {
    return html`<div class="valuecell">
      <nlc-token-field
        mode="path"
        data-cond-ref
        .label=${this.text("condRef")}
        .tree=${this.tree}
        .value=${row.ref ?? ""}
        ?readonly=${this.readonly}
        @input=${(event: Event) => {
          event.stopPropagation();
          this.#setAt(path, {
            ...row,
            ref: (event.target as HTMLInputElement).value,
          });
        }}
        @change=${(event: Event) => event.stopPropagation()}
      ></nlc-token-field>
      ${this.#refToggle(row, path)}
    </div>`;
  }

  /** The switch between a typed value and other data (only with a tree, for the operators that compare). */
  #refToggle(row: ConditionRow, path: readonly number[]) {
    if (this.readonly || !this.tree.length || !OPS_WITH_REF.includes(row.op))
      return nothing;
    const on = row.ref !== undefined;
    return html`<nlc-button
      size="xs"
      variant="subtle"
      data-action="toggle-ref"
      aria-pressed=${on ? "true" : "false"}
      title=${this.text(on ? "condUseValue" : "condUseRef")}
      aria-label=${this.text(on ? "condUseValue" : "condUseRef")}
      @click=${() => {
        const next: ConditionRow = {
          path: row.path,
          op: row.op,
          ...(row.fn ? { fn: row.fn } : {}),
        };
        if (!on) next.ref = "";
        else
          next.value = ["gt", "gte", "lt", "lte"].includes(row.op)
            ? undefined
            : "";
        this.#setAt(path, next);
      }}
      >${on ? "abc" : "⇄"}</nlc-button
    >`;
  }

  #valueInput(row: ConditionRow, path: readonly number[]) {
    if (OPS_WITHOUT_VALUE.includes(row.op)) return nothing;
    if (row.ref !== undefined) return this.#refInput(row, path);
    if (OPS_WITH_LIST.includes(row.op))
      return html`<nlc-select
        class="valuecell single"
        multiple
        creatable
        searchable
        .label=${this.text("condValues")}
        .data=${[...new Set([...(this.#nodeOf(row)?.options ?? []), ...((row.value as ConditionValue[]) ?? []).map(String)])]}
        .value=${((row.value as ConditionValue[]) ?? []).map(String)}
        ?disabled=${this.readonly}
        @change=${(event: Event) => {
          const v = valueOf(event);
          const list = (Array.isArray(v) ? v : [])
            .filter(
              (x): x is string => typeof x === "string" && x.trim() !== "",
            )
            .map((x) => x.trim());
          this.#setAt(path, { ...row, value: list });
        }}
      ></nlc-select>`;
    const node = row.fn ? undefined : this.#nodeOf(row);
    const type = this.#typeOf(row);
    const numeric =
      ["gt", "gte", "lt", "lte"].includes(row.op) ||
      (type === "number" && (row.op === "eq" || row.op === "ne"));
    const kind = numeric
      ? "number"
      : type === "bool"
        ? "bool"
        : kindOf(row.value);
    const choices = node?.value === "choice" ? node.options : undefined;
    const canKind = (row.op === "eq" || row.op === "ne") && !type;
    const toggle = this.#refToggle(row, path);
    const input = choices
      ? html`<nlc-select
          .label=${this.text("condValue")}
          .data=${choices}
          .value=${typeof row.value === "string" ? row.value : ""}
          ?disabled=${this.readonly}
          @change=${(event: Event) => this.#setAt(path, { ...row, value: String(valueOf(event) ?? "") })}
        ></nlc-select>`
      : kind === "number"
        ? html`<nlc-number-input
            .label=${this.text("condValue")}
            .value=${typeof row.value === "number" ? String(row.value) : ""}
            ?disabled=${this.readonly}
            @input=${(event: Event) => {
              const text = (event.target as HTMLInputElement).value;
              this.#setAt(path, {
                ...row,
                value:
                  text === "" || !Number.isFinite(Number(text))
                    ? undefined
                    : Number(text),
              });
            }}
          ></nlc-number-input>`
        : kind === "bool"
          ? html`<nlc-select
              .label=${this.text("condValue")}
              .data=${[
                { value: "true", label: "true" },
                { value: "false", label: "false" },
              ]}
              .value=${String(row.value)}
              ?disabled=${this.readonly}
              @change=${(event: Event) =>
                this.#setAt(path, {
                  ...row,
                  value: valueOf(event) === "true",
                })}
            ></nlc-select>`
          : html`<nlc-text-input
              .label=${this.text("condValue")}
              .placeholder=${this.text("condValuePlaceholder")}
              .value=${typeof row.value === "string" ? row.value : ""}
              ?disabled=${this.readonly}
              @input=${(event: Event) =>
                this.#setAt(path, {
                  ...row,
                  value: (event.target as HTMLInputElement).value,
                })}
            ></nlc-text-input>`;
    return html`<div
      class=${canKind || toggle !== nothing ? "valuecell" : "valuecell single"}
    >
      ${input} ${toggle}
      ${
        canKind
          ? html`<nlc-select
              aria-label=${this.text("condValue")}
              .data=${(["text", "number", "bool"] as Kind[]).map((k) => ({
                value: k,
                label: this.text(
                  k === "text"
                    ? "condKindText"
                    : k === "number"
                      ? "condKindNumber"
                      : "condKindBool",
                ),
              }))}
              .value=${kind}
              ?disabled=${this.readonly}
              @change=${(event: Event) => {
                const to = valueOf(event) as Kind;
                const text = row.value === undefined ? "" : String(row.value);
                this.#setAt(path, {
                  ...row,
                  value:
                    to === "bool"
                      ? text === "true"
                      : to === "number"
                        ? text !== "" && Number.isFinite(Number(text))
                          ? Number(text)
                          : undefined
                        : text,
                });
              }}
            ></nlc-select>`
          : nothing
      }
    </div>`;
  }

  #renderRow(row: ConditionRow, path: readonly number[]) {
    const problem = checkRow(row);
    const shown = row.path === "" && !row.value ? "" : problem;
    return html`<div class="row" data-row=${path.join(".")}>
      ${
        this.tree.length
          ? html`<nlc-token-field
              class="pathcell"
              mode="path"
              .label=${this.text("condVariable")}
              .tree=${this.tree}
              .value=${row.path}
              ?readonly=${this.readonly}
              @input=${(event: Event) => {
                event.stopPropagation();
                this.#setAt(
                  path,
                  this.#withPath(row, (event.target as HTMLInputElement).value),
                );
              }}
              @change=${(event: Event) => event.stopPropagation()}
            ></nlc-token-field>`
          : html`<nlc-autocomplete
              .label=${this.text("condVariable")}
              .placeholder=${this.text("condPathPlaceholder")}
              .data=${this.fields.map((f) => f.path)}
              .value=${row.path}
              ?disabled=${this.readonly}
              @input=${(event: Event) => {
                event.stopPropagation();
                this.#setAt(path, {
                  ...row,
                  path: String(valueOf(event) ?? "").trim(),
                });
              }}
              @change=${(event: Event) => event.stopPropagation()}
            ></nlc-autocomplete>`
      }
      ${this.tree.length ? this.#fnSelect(row, path) : nothing}
      <nlc-select
        .label=${this.text("condOperator")}
        .data=${this.#rowOps(row).map((op) => ({ value: op, label: this.text(OP_KEYS[op]) }))}
        .value=${row.op}
        ?disabled=${this.readonly}
        @change=${(event: Event) => {
          const op = valueOf(event) as ConditionOp;
          if ((CONDITION_OPS as readonly string[]).includes(op))
            this.#setAt(path, withOp(row, op));
        }}
      ></nlc-select>
      ${this.#valueInput(row, path)}
      ${
        this.readonly
          ? nothing
          : html`<nlc-button
              size="xs"
              variant="subtle"
              color="danger"
              data-action="remove-row"
              @click=${() => this.#setAt(path, null)}
              aria-label=${this.text("condRemoveRow")}
              title=${this.text("condRemoveRow")}
              >✕</nlc-button
            >`
      }
      ${
        shown && (row.path !== "" || row.value !== "")
          ? html`<div class="err" role="alert">
              ${this.text(ERR_KEYS[shown] ?? "condErrPath")}
            </div>`
          : nothing
      }
    </div>`;
  }

  /** A group: its join (with more than one item), its rows and nested groups, the buttons to add a row or a group. */
  #renderGroup(
    group: ConditionGroup,
    path: readonly number[],
    level: number,
  ): TemplateResult {
    const nested = path.length > 0;
    const start = this.tree.length ? "" : (this.fields[0]?.path ?? "");
    const body = html`${
      group.rows.length > 1
        ? html`<nlc-select
            class="join"
            data-cond-join
            .label=${this.text("condJoin")}
            .data=${[
              { value: "and", label: this.text("condJoinAnd") },
              { value: "or", label: this.text("condJoinOr") },
            ]}
            .value=${group.join}
            ?disabled=${this.readonly}
            @change=${(event: Event) => {
              const join = valueOf(event) === "or" ? "or" : "and";
              this.#setAt(path, { ...group, join });
            }}
          ></nlc-select>`
        : nothing
    }
    ${
      group.rows.length
        ? group.rows.map((node, i) =>
            isGroup(node)
              ? this.#renderGroup(node, [...path, i], level + 1)
              : this.#renderRow(node, [...path, i]),
          )
        : html`<nlc-text size="sm" c="dimmed"
            >${this.text("condEmpty")}</nlc-text
          >`
    }
    ${
      this.readonly
        ? nothing
        : html`<div class="head">
            <span class="adds">
              <nlc-button
                size="xs"
                variant="default"
                data-action="add-row"
                @click=${() => this.#setAt(path, { ...group, rows: [...group.rows, newRow(start)] })}
                >+ ${this.text("condAddRow")}</nlc-button
              >
              ${
                level < CONDITION_MAX_DEPTH
                  ? html`<nlc-button
                      size="xs"
                      variant="subtle"
                      data-action="add-group"
                      @click=${() => this.#setAt(path, { ...group, rows: [...group.rows, newGroup(group.join, start)] })}
                      >+ ${this.text("condAddGroup")}</nlc-button
                    >`
                  : nothing
              }
            </span>
            ${
              nested
                ? html`<nlc-button
                    size="xs"
                    variant="subtle"
                    color="danger"
                    data-action="remove-group"
                    @click=${() => this.#setAt(path, null)}
                    >${this.text("condRemoveGroup")}</nlc-button
                  >`
                : nothing
            }
          </div>`
    }`;
    return nested
      ? html`<div class="group" data-group=${path.join(".")}>${body}</div>`
      : body;
  }

  /**
   * The editor of the condition kept as text. By default an expression `nlc-token-field` (with a `tree`) or a text
   * input; a subclass may return its own and call `emitValue()`.
   */
  protected renderTextMode(): TemplateResult {
    const onValue = (event: Event) => {
      event.stopPropagation();
      const text = (event.target as HTMLInputElement).value;
      this.emitValue(text.trim() === "" ? undefined : text);
    };
    return this.tree.length
      ? html`<nlc-token-field
          mode="expression"
          .label=${this.label}
          .helper=${this.helper}
          .error=${this.error}
          .tree=${this.tree}
          .value=${this.value ?? ""}
          ?required=${this.required}
          ?readonly=${this.readonly}
          @input=${onValue}
          @change=${(event: Event) => event.stopPropagation()}
        ></nlc-token-field>`
      : html`<nlc-text-input
          .label=${this.label}
          .helper=${this.helper}
          .error=${this.error}
          .value=${this.value ?? ""}
          ?required=${this.required}
          ?readonly=${this.readonly}
          @input=${onValue}
          @change=${(event: Event) => event.stopPropagation()}
        ></nlc-text-input>`;
  }

  override render() {
    const group = this._group;
    if (this._text)
      return html`<div class="box">
        ${
          this.isUnknown()
            ? html`<nlc-alert color="warning"
                >${this.text("condUnknown")}</nlc-alert
              >`
            : nothing
        }
        ${this.renderTextMode()}
        ${
          this.readonly
            ? nothing
            : html`<div class="head">
                <nlc-button
                  size="xs"
                  variant="default"
                  data-action="to-builder"
                  @click=${() => {
                    const parsed = parseCondition(this.value ?? "");
                    this._group = parsed ?? { join: "and", rows: [] };
                    this._text = false;
                    if (!parsed)
                      this.emitValue(buildCondition(this._group) || undefined);
                  }}
                  >${this.isUnknown() ? this.text("condRestart") : this.text("condAsBuilder")}</nlc-button
                >
              </div>`
        }
      </div>`;
    const text = buildCondition(group);
    return html`<div class="box" data-condition-builder>
      <div class="head">
        <nlc-text fw="600">${this.label}${this.required ? " *" : ""}</nlc-text>
        ${
          this.readonly
            ? nothing
            : html`<nlc-button
                size="xs"
                variant="subtle"
                data-action="to-text"
                @click=${() => (this._text = true)}
                >${this.text("condAsText")}</nlc-button
              >`
        }
      </div>
      ${this.helper ? html`<nlc-text size="sm" c="dimmed">${this.helper}</nlc-text>` : nothing}
      ${this.#renderGroup(group, [], 1)}
      ${
        this.error && !text
          ? html`<div class="err" role="alert">${this.error}</div>`
          : nothing
      }
      ${
        text
          ? html`<div class="preview">
              <nlc-text size="xs" c="dimmed"
                >${this.text("condPreview")}</nlc-text
              >
              <nlc-code>${text}</nlc-code>
            </div>`
          : nothing
      }
    </div>`;
  }
}

define("nlc-condition-builder", nlcConditionBuilder);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-condition-builder": nlcConditionBuilder;
  }
}
