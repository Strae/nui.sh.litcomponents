# `<nlc-tour>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/tour";
```

Product walkthrough: highlights one element at a time (spotlight) with an explanation
card. Keyboard: ←/→ previous/next, Esc closes; focus stays in the card.

Attributes: `opened`, `active` (step index), `padding` (px around the target, 6),
`labels` (JSON `{ next, prev, done, skip }`). Property `steps: TourStep[]`.
Methods: `start()`, `next()`, `prev()`, `close()`.

## Properties

| Property  | Attribute            | Type                                                         | Default                                                      | Description |
| --------- | -------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | ----------- |
| `opened`  | `opened` (reflected) | `boolean`                                                    | `false`                                                      |             |
| `active`  | `active`             | `number`                                                     | `0`                                                          |             |
| `padding` | `padding`            | `number`                                                     | `6`                                                          |             |
| `labels`  | `labels`             | `{ next: string; prev: string; done: string; skip: string }` | `{ next: "Next", prev: "Back", done: "Done", skip: "Skip" }` |             |
| `steps`   | —                    | `TourStep[]`                                                 | `[]`                                                         |             |

## Methods

| Method             | Description |
| ------------------ | ----------- |
| `start(index)`     |             |
| `next()`           |             |
| `prev()`           |             |
| `close(completed)` |             |

## Events

| Name        | Description                        |
| ----------- | ---------------------------------- |
| `change`    | Step changed, `detail: { active }` |
| `nlc-close` | `detail: { completed }`            |

## CSS parts

| Name                                                          | Description |
| ------------------------------------------------------------- | ----------- |
| `spotlight`, `card`, `title`, `content`, `footer`, `progress` |             |

## CSS custom properties

| Name                                                                            | Description |
| ------------------------------------------------------------------------------- | ----------- |
| `--nlc-tour-overlay`, `--nlc-tour-width (320px)`, `--nlc-tour-spotlight-radius` |             |

## Example

Adapted from `src/components/tour/tour.demo.html`, texts in English (run `npm run dev`, then `?only=tour`):

```html
<nlc-group>
  <nlc-button id="tour-start">Start the tour</nlc-button>
  <nlc-button id="tour-a" variant="light">New</nlc-button>
  <nlc-button id="tour-b" variant="default">Settings</nlc-button>
</nlc-group>
<nlc-tour id="tour"></nlc-tour>
<script>
  const tour = document.getElementById("tour");
  tour.steps = [
    {
      title: "Welcome 👋",
      content: "Here are the main features in three steps.",
    },
    {
      target: "#tour-a",
      title: "Create",
      content: "Create a new item from here.",
      placement: "bottom",
    },
    {
      target: "#tour-b",
      title: "Settings",
      content: "Customize the application.",
      placement: "right",
    },
  ];
  document
    .getElementById("tour-start")
    .addEventListener("click", () => tour.start());
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
