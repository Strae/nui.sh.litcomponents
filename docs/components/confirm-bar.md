# `<nlc-confirm-bar>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/confirm-bar";
```

The **Confirm / Cancel bar** of a guided editor: a card with a large radius and shadow, stuck to the bottom of its
container, with the list of what is still missing as its header and a muted footer with **Cancel** (danger outline,
left) and **Confirm** (primary, right). While something is missing Confirm is disabled, so a step cannot be skipped until
the page is complete. In `readonly` the bar only offers **Close**.

| Property                                    | Attribute                                      | Description                                                                                       |
| ------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `missing`                                   | —                                              | `string[]`: the messages of what is missing (empty: nothing missing)                              |
| `intro`                                     | `intro`                                        | Line above the list (default `str("confirmMissing")`)                                             |
| `confirmLabel`, `cancelLabel`, `closeLabel` | `confirm-label`, `cancel-label`, `close-label` | Button names (default `str()` keys `confirmConfirm`, `confirmCancel`, `confirmClose`)             |
| `disabled`                                  | `disabled`                                     | Blocks Confirm for other reasons                                                                  |
| `readonly`                                  | `readonly`                                     | Only Close                                                                                        |
| `busy`                                      | `busy`                                         | Confirm shows a loader                                                                            |
| `docked`                                    | `docked`                                       | Anchored to the bottom of the content area: full width, top border, no radius, no floating shadow |

Slots: default (between the list and the buttons), `actions` (extra buttons before Confirm).
Events: `nlc-confirm` (never while something is missing), `nlc-cancel` (also for Close). Parts: `bar`, `missing`, `icon`,
`list`, `footer`, `cancel`, `confirm` (buttons carry `data-action="cancel|confirm"`).

## Docked variant

`docked` turns the floating card into a bar anchored to the bottom of the content area. The bar stays `position: sticky; bottom: 0` (in the flow, so it never covers the last block)
and gets `margin-top: auto`: inside a container with `display: flex; flex-direction: column` and a `min-height` that fills
the window, it sits at the bottom of the window even on a short page. `--nlc-confirm-bar-bleed` (default `0px`) makes
the bar extend over the container's side padding, so it spans the whole content area:

```html
<section
  style="display:flex;flex-direction:column;min-height:100%;padding:0 1.5rem;--nlc-confirm-bar-bleed:1.5rem"
>
  …editor…
  <nlc-confirm-bar docked></nlc-confirm-bar>
</section>
```

CSS custom property: `--nlc-confirm-bar-bleed`.

## Accessibility

The missing list is a `role="status"` region, so a change is announced; the disabled Confirm button is reached by the
list that explains why.
