# `<nlc-choice-cards>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/choice-cards";
```

A choice among a few options as **colored cards** (a title and a line of description each), the selected one with a
thick outline. It is a radio group: the arrows move and select,
Tab leaves it. Prefer it to a select when there are fewer than about a dozen options and their descriptions help to choose.

| Property   | Type                                                 | Description                                                                                             |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `items`    | `{ value, label, description?, tone?, disabled? }[]` | The cards; `tone`: `entity`, `field`, `value`, `rule` or `system` (outline color, as the path segments) |
| `value`    | `string`                                             | The selected value                                                                                      |
| `label`    | `string`                                             | Accessible name of the group                                                                            |
| `disabled` | `boolean`                                            |                                                                                                         |

Event: `change` (`detail: { value }`). Parts: `card`, `title`, `description`. `--nlc-choice-selected` sets the color of the
selected outline (default violet).
