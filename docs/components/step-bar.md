# `<nlc-step-bar>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/step-bar";
```

The **horizontal stepper** at the top of the guided editors: numbered circles joined by lines, a check
in a filled circle on the complete steps, an outlined circle on the current one. It only shows and navigates: unlike
[stepper](stepper.md) it holds no content. The page decides what a step is (a section to scroll to, a card of a
carousel) and which steps are complete. Under 640px wide the labels of the other steps are hidden.

| Property  | Type                      | Description             |
| --------- | ------------------------- | ----------------------- |
| `steps`   | `{ key, label, done? }[]` | The steps in order      |
| `current` | `string`                  | Key of the current step |

Event: `nlc-select` (`detail: { key, index }`) when a step is activated (a real `button`, `aria-current="step"` on the
current one). Parts: `step`, `circle`, `label`, `line`. `--nlc-step-color` sets the color (default primary).

## Counts and disabled steps

A step may carry `count` (shown in a small badge after the label, part `count`, e.g. "Fields `5`") and `disabled`
(the step cannot be activated; e.g. the sub-pages of an entity type that is not saved yet).
