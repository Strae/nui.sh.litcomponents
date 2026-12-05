# `<nlc-action-bar>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/action-bar";
```

Bar of actions, in three variants:

- `floating` (default): bulk actions at the bottom of the viewport (e.g. when table rows
  are selected), shown with `opened`. Mobile first: full width with safe-area padding on
  phones, a centered pill from 576px.
- `sticky`: page subheader sticking under the app header (title and meta in `label`,
  actions at the end), always visible.
- `footer`: actions at the end of a modal or form (totals or notes in `label`), always
  visible.

Attributes: `variant` (`floating|sticky|footer`), `opened` (floating), `label` (e.g.
"3 selected"), `position` (`fixed|absolute`, floating), `segmented` (the actions are
joined into one segmented group, as in a toolbar).

## Properties

| Property  | Attribute             | Type                                 | Default      | Description |
| --------- | --------------------- | ------------------------------------ | ------------ | ----------- |
| `opened`  | `opened` (reflected)  | `boolean`                            | `false`      |             |
| `label`   | `label`               | `string`                             | `""`         |             |
| `variant` | `variant` (reflected) | `"floating" \| "sticky" \| "footer"` | `"floating"` |             |

## Slots

| Name      | Description                                            |
| --------- | ------------------------------------------------------ |
| (default) | Actions (buttons)                                      |
| `label`   | Label content (overrides `label`): title, meta, totals |

## CSS parts

| Name                      | Description |
| ------------------------- | ----------- |
| `bar`, `label`, `actions` |             |

## CSS custom properties

| Name                                                                       | Description                                         |
| -------------------------------------------------------------------------- | --------------------------------------------------- |
| `--nlc-action-bar-offset`, `--nlc-action-bar-bg`, `--nlc-action-bar-color` |                                                     |
| `--nlc-action-bar-sticky-top`                                              | Offset of the `sticky` variant (e.g. header height) |

## Example

Adapted from `src/components/action-bar/action-bar.demo.html`, texts in English (run `npm run dev`, then `?only=action-bar`):

```html
<nlc-checkbox-group
  id="ab-group"
  label="Select some files to show the action bar"
>
  <nlc-checkbox value="a" label="report.pdf"></nlc-checkbox>
  <nlc-checkbox value="b" label="photo.jpg"></nlc-checkbox>
  <nlc-checkbox value="c" label="note.txt"></nlc-checkbox>
</nlc-checkbox-group>
<nlc-action-bar id="ab">
  <nlc-button size="xs" variant="white" radius="full">Download</nlc-button>
  <nlc-button size="xs" color="danger" radius="full">Delete</nlc-button>
</nlc-action-bar>
<script>
  const abg = document.getElementById("ab-group");
  const ab = document.getElementById("ab");
  abg.addEventListener("change", () => {
    ab.label = `${abg.value.length} selezionati`;
    ab.opened = abg.value.length > 0;
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Sticky subheader and footer

```html
<nlc-action-bar
  variant="sticky"
  segmented
  style="--nlc-action-bar-sticky-top: 60px"
>
  <div slot="label">
    <nlc-title order="5">Edit invoice INV-2026-001</nlc-title>
    <nlc-text size="xs" c="dimmed"
      >Modified on 24/10/2026 ·
      <nlc-badge size="xs" variant="light">Draft</nlc-badge></nlc-text
    >
  </div>
  <nlc-button size="xs" variant="default">Create DDT</nlc-button>
  <nlc-button size="xs" variant="default">Send email</nlc-button>
  <nlc-button size="xs" variant="default">Print PDF</nlc-button>
</nlc-action-bar>
<nlc-action-bar variant="footer">
  <nlc-text slot="label" size="sm">Document total <b>€ 18,050.50</b></nlc-text>
  <nlc-button size="sm" variant="default">Cancel</nlc-button>
  <nlc-button size="sm">Convert to invoice</nlc-button>
</nlc-action-bar>
```
