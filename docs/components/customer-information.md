# Customer Information

Last updated: 2026-12-05

`<nlc-customer-information>` is a themeable section container for customer forms or summaries. It provides a heading, optional description, and slots for an icon, actions, and the section content. It owns no customer data or persistence.

```html
<nlc-customer-information
  heading="Customer information"
  description="Billing details"
>
  <nlc-text-input label="Company name"></nlc-text-input>
  <nlc-button slot="actions" variant="subtle">Edit</nlc-button>
</nlc-customer-information>
```

| Property      | Type     | Default |
| ------------- | -------- | ------- |
| `heading`     | `string` | `""`    |
| `description` | `string` | `""`    |

Slots: default content, `icon`, `actions`. Parts: `root`, `header`, `icon`, `titles`, `heading`, `description`, `actions`, `content`. Styling uses shared theme tokens.
