# `<nlc-stepper>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/stepper";
```

Registers `<nlc-stepper>`, `<nlc-step>`.

Multi-step progress. Mobile first: steps are stacked vertically on small screens and
laid out horizontally from 576px (unless `orientation="vertical"`). The current step's circle is filled with the
accent; the done ones and those still to do are outlines (the done ones with a check in the accent color).
The active step's children are shown below the steps; children with
`slot="completed"` are shown when every step is done (`active` = number of steps).

Attributes: `active` (0-based), `orientation`, `color`, `allow-step-click`
(go back by clicking completed steps; default true), `free-navigation` (every step that is not
`disabled` can be clicked, also the ones after the active step: for data that already exists).

## Properties

| Property         | Attribute                 | Type                         | Default        | Description                                                                           |
| ---------------- | ------------------------- | ---------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| `active`         | `active` (reflected)      | `number`                     | `0`            |                                                                                       |
| `orientation`    | `orientation` (reflected) | `"horizontal" \| "vertical"` | `"horizontal"` |                                                                                       |
| `allowStepClick` | `allow-step-click`        | `boolean`                    | `true`         |                                                                                       |
| `freeNavigation` | `free-navigation`         | `boolean`                    | `false`        | Every step that is not `disabled` can be clicked, also the ones after the active step |
| `steps`          | —                         |                              |                |                                                                                       |

## Methods

| Method   | Description |
| -------- | ----------- |
| `next()` |             |
| `prev()` |             |

## Events

| Name     | Description                                 |
| -------- | ------------------------------------------- |
| `change` | `detail: { active }` when a step is clicked |

## Slots

| Name        | Description                 |
| ----------- | --------------------------- |
| (default)   | `nlc-step` elements         |
| `completed` | Content after the last step |

## CSS parts

| Name                            | Description |
| ------------------------------- | ----------- |
| `steps`, `separator`, `content` |             |

## CSS custom properties

| Name                                      | Description |
| ----------------------------------------- | ----------- |
| `--nlc-stepper-icon-size`, `--nlc-accent` |             |

## `<nlc-step>`

A step of `nlc-stepper`. Its children are the content shown while it is active.

Attributes: `label`, `description`, `loading`, `error`, `disabled`
(state/index are managed by the stepper).

### Properties

| Property      | Attribute              | Type                                      | Default      | Description |
| ------------- | ---------------------- | ----------------------------------------- | ------------ | ----------- |
| `label`       | `label`                | `string`                                  |              |             |
| `description` | `description`          | `string`                                  |              |             |
| `loading`     | `loading` (reflected)  | `boolean`                                 |              |             |
| `error`       | `error` (reflected)    | `boolean`                                 |              |             |
| `disabled`    | `disabled` (reflected) | `boolean`                                 |              |             |
| `index`       | —                      | `number`                                  | `0`          |             |
| `state`       | —                      | `"inactive" \| "progress" \| "completed"` | `"inactive"` |             |

### Slots

| Name             | Description                                     |
| ---------------- | ----------------------------------------------- |
| (default)        | Step content (shown in the stepper when active) |
| `icon`           | Custom icon (default: step number)              |
| `completed-icon` | Icon when completed (default: check)            |

### CSS parts

| Name                           | Description |
| ------------------------------ | ----------- |
| `icon`, `label`, `description` |             |

## Example

Adapted from `src/components/stepper/stepper.demo.html`, texts in English (run `npm run dev`, then `?only=stepper`):

```html
<nlc-stepper id="stepper" active="1">
  <nlc-step label="Account" description="Create an account"
    ><nlc-text>Step 1: sign-in data.</nlc-text></nlc-step
  >
  <nlc-step label="Verify" description="Check your email"
    ><nlc-text>Step 2: enter the code you received.</nlc-text></nlc-step
  >
  <nlc-step label="Done" description="Sign in"
    ><nlc-text>Step 3: all set.</nlc-text></nlc-step
  >
  <nlc-text slot="completed" c="success">Done! 🎉</nlc-text>
</nlc-stepper>
<nlc-group>
  <nlc-button variant="default" id="stepper-prev">Back</nlc-button>
  <nlc-button id="stepper-next">Next</nlc-button>
</nlc-group>
<script>
  const st = document.getElementById("stepper");
  document
    .getElementById("stepper-prev")
    .addEventListener("click", () => st.prev());
  document
    .getElementById("stepper-next")
    .addEventListener("click", () => st.next());
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

_Last updated: 2026-11-08_
