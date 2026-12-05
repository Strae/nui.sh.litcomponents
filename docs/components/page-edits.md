# `<nlc-page-edits>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/page-edits";
```

Page edits panel for pending and recently committed changes. It groups entries,
shows before/after values, applies undo directly, and tracks parallel save progress.
The element uses nlc theme tokens and composes `nlc-card`, `nlc-scroll-area`,
`nlc-badge` and `nlc-button`.

Set the `changes` property to an array of `NlcPageEdit` objects. Each change has
an `id`, `label`, `type`, `enabled` and `pending` value, and may include
`undoFn`, `saveFn`, `fields`, `groupLabel`, `fieldDiffs` and `timestamp`.
`saveFn` may return a Promise or an Observable-like object with `subscribe`.
If there are pending changes but none has a `saveFn`, Save emits
`nlc-page-edits-save` for the host to persist them. When a save of every pending change finishes,
`nlc-page-edits-saved` reports `{ saved, failed }` (the failed changes show their error next to them).

## Attributes and properties

| Property         | Attribute                | Type                     | Default                               | Description                                                                                                                                                                                                                                                                             |
| ---------------- | ------------------------ | ------------------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changes`        | —                        | `NlcPageEdit[]`          | `[]`                                  | Entries to display; set as a property.                                                                                                                                                                                                                                                  |
| `heading`        | `heading`                | `string`                 | `"Pending edits"`                     | Panel heading.                                                                                                                                                                                                                                                                          |
| `description`    | `description`            | `string`                 | `"Changes made on this page"`         | Supporting text.                                                                                                                                                                                                                                                                        |
| `autoTrackLabel` | `auto-track-label`       | `string`                 | `"Auto-track"`                        | Tracking indicator.                                                                                                                                                                                                                                                                     |
| `saveLabel`      | `save-label`             | `string`                 | `"Save changes"`                      | Save action text.                                                                                                                                                                                                                                                                       |
| `discardLabel`   | `discard-label`          | `string`                 | `"Discard all"`                       | Discard action text.                                                                                                                                                                                                                                                                    |
| `dismissLabel`   | `dismiss-label`          | `string`                 | `"Dismiss"`                           | Dismiss action text.                                                                                                                                                                                                                                                                    |
| `closeLabel`     | `close-label`            | `string`                 | `"Close"`                             | Completion action text.                                                                                                                                                                                                                                                                 |
| `undoLabel`      | `undo-label`             | `string`                 | `"Undo"`                              | Undo action and accessible name.                                                                                                                                                                                                                                                        |
| `emptyLabel`     | `empty-label`            | `string`                 | `"No changes to show"`                | Empty list text.                                                                                                                                                                                                                                                                        |
| `collapsed`      | `collapsed`              | `boolean`                | `false`                               | Hides the edit list.                                                                                                                                                                                                                                                                    |
| `maxHeight`      | `max-height`             | `string`                 | `"580px"`                             | Maximum list height.                                                                                                                                                                                                                                                                    |
| `hideActions`    | `hide-actions`           | `boolean`                | `false`                               | No footer buttons while changes are pending (the host has its own Save and Discard).                                                                                                                                                                                                    |
| `savingLabel`    | `saving-label`           | `string`                 | `"Saving"`                            | Header while saving, followed by `(done/total)`.                                                                                                                                                                                                                                        |
| `savedLabel`     | `saved-label`            | `string`                 | `"All changes saved"`                 | Header when every change of a save was saved.                                                                                                                                                                                                                                           |
| `doneLabel`      | `done-label`             | `string`                 | `"Saved"`                             | Accessible name of the tick of a saved change.                                                                                                                                                                                                                                          |
| `failedLabel`    | `failed-label`           | `string`                 | `"Not saved"`                         | A failed change (before its error) and the header count of the failed ones.                                                                                                                                                                                                             |
| `closable`       | `closable`               | `boolean`                | `false`                               | A close button in the header: `nlc-page-edits-close` (the changes stay), for a panel shown as a popup.                                                                                                                                                                                  |
| `tone`           | `tone`                   | `"default" \| "inverse"` | `"default"`                           | `inverse`: the theme's text color as background and its background as text, like a command bar; the theme tokens are redefined inside the panel, so buttons and diffs follow.                                                                                                           |
| `appearance`     | `appearance`             | `"panel" \| "cards"`     | `"panel"`                             | `cards`: for a host column with its own title: no frame and no header while idle (a status line while saving, saved or failed), one card per group with its undo / save commands in the card's footer, no height limit, the save / discard buttons under the cards.                     |
| `pageStyle`      | `page-style` (reflected) | `"paper" \| "material"`  | the user's page style, else `"paper"` | The look of the cards (`appearance="cards"`), see [Page style](#page-style). Follows the user's global page style like `nlc-modal` (`localStorage` `nlc-modal-look`, window event `nlc-modal-look`: `metro` is `material`); the attribute sets it until the next change of that choice. |

`NlcPageEdit.type` accepts `form`, `item-draft`, `group-draft`, `group-add`,
`group-edit`, `group-delete`, `item-add` or `item-delete`. A field diff has a
`fieldLabel` and optional `beforeValue` and `afterValue`. `timestamp` is a
Unix timestamp in milliseconds.

Each diff row of an entry is one line of its grid: the row actions (on the
first line), the `fieldLabel` of the field or attribute (on the left, once
per row, muted and cut with an ellipsis beyond 12rem, 7rem on phones, full
text in the tooltip), the value before (neutral and struck through,
right-aligned) and the value after (green, left-aligned). A row built from
`fields` (no `fieldDiffs`) has
an empty label cell.

A change that arrives while the panel is shown (a new id in `changes`) enters with the spring of the toasts
(`SpringList` of `core`: from the top, 18px), the changes already there slide to their new place; nothing springs at
the first render, and nothing moves with reduced motion.

## Page style

With `appearance="cards"` (the Changes column) the Paper / Material page style changes **only the look** of the cards,
never a size or a position: the box, the padding and the 1px borders are the same in both styles (the Paper tint and
the Material elevation are colors and shadows only).

- **Paper** (`page-style="paper"`): each card has the same neutral light surface as the compact Activity cards,
  almost square corners (2px), a faint shadow, no sheet under it and nothing rotated; removed values stay neutral and
  struck through; the group count is outlined in the primary color and uppercase; the
  dividers between changes and above the card's commands are dashed.
- **Material** (`page-style="material"`): rounded cards (10px) with a light elevation and a softer border, the group
  count a tonal pill (primary at 12% with the primary text), solid dividers.

The panel appearance (`panel`) does not change with the page style.

## Saving

A save shows a spinner on each change, then a tick or `!`. When every change
was saved the header says `saved-label` and the panel closes by itself after
800 ms (`nlc-page-edits-dismiss`). When some fail it stays open: the header
shows `failed-label: failed/total`, each failed change keeps a neutral surface and shows
`failed-label: <message>` (the message of the rejected Promise, of the
Observable error or of the thrown error: an `Error`, a string or an object with
`message`), and the footer offers Save and Discard again.

## Events

| Name                     | Detail                       | Description                                                                             |
| ------------------------ | ---------------------------- | --------------------------------------------------------------------------------------- |
| `nlc-page-edits-save`    | `{ changes: NlcPageEdit[] }` | Save requested when no per-entry save callbacks are available.                          |
| `nlc-page-edits-discard` | —                            | Discard requested.                                                                      |
| `nlc-page-edits-undo`    | `{ change: NlcPageEdit }`    | Undo requested and `undoFn` called immediately.                                         |
| `nlc-page-edits-dismiss` | —                            | The panel was dismissed, or closed by itself after a save where every change was saved. |
| `nlc-page-edits-close`   | —                            | The header close button (`closable`) was pressed; the changes stay.                     |

## CSS parts and properties

Parts: `panel`, `header`, `close`, `list`, `group`, `item`, `diff`, `field`
(the label cell of a diff row), `error` (the error of a failed change),
`footer`. The header (about 36px) and the footer are compact, like those of
`nlc-modal`. Row and group undo commands act immediately without a confirmation dialog.

CSS custom properties: `--nlc-page-edits-width` (default `640px`) and
`--nlc-page-edits-max-height` (default `580px`); with `tone="inverse"`,
`--nlc-page-edits-inverse-bg` and `--nlc-page-edits-inverse-color` (default the
theme text and background colors). The panel inherits the active
nlc theme, including shadcn semantic colors.

## Example

See `src/components/page-edits/page-edits.demo.html` in the playground (`?only=page-edits`).

```html
<nlc-page-edits
  id="edits"
  description="Changes made to invoice #INV-2023-001"
></nlc-page-edits>
<script type="module">
  import "nui.sh.litcomponents/page-edits";

  const edits = document.querySelector("#edits");
  edits.changes = [
    {
      id: "company-name",
      label: "Company name",
      type: "form",
      enabled: true,
      pending: true,
      groupLabel: "Customer information",
      fieldDiffs: [
        { fieldLabel: "Name", beforeValue: "Acme", afterValue: "Acme Ltd." },
      ],
      undoFn: () => restoreCompanyName(),
      saveFn: () => saveCompanyName(),
    },
  ];
</script>
```

The component does not make network requests. The host supplies data and
callbacks, or handles the composed events.

## Methods

| Method      | Description                                               |
| ----------- | --------------------------------------------------------- |
| `save()`    | Saves the pending changes, as the save button does.       |
| `discard()` | Discards the pending changes, as the discard button does. |
