# The store's e-mails

`public/emails/<key>.html` replaces the look of the message with that key. `_layout.html` wraps every
file, which goes where `{content}` is. Delete a file to use the wording of the Admin. The Admin's
**E-mails** page previews each message. The subject and the plain-text version come from the Admin.

Keys: `order.pending_payment`, `order.paid`, `order.processing`, `order.shipped`, `order.delivered`,
`order.returned`, `order.refunded`, `order.canceled`, `downloads`, `subscription.past_due`,
`subscription.suspended`, `subscription.canceled`, `password_reset`, `sign_in_code`, `test`.

| Variable | Where |
| :--- | :--- |
| `{order}`, `{total}` | Order messages |
| `{items}` | Order messages, except the refund: table of products with image |
| `{totals}`, `{address}`, `{payment_method}` | Order messages, except the refund. Each brings its own label and may be empty |
| `{order_link}` | Order messages. In a button use `href="{order_link_attr}"` |
| `{refund}` | `order.refunded` |
| `{plan}` | Subscription messages |
| `{code}`, `{link}`, `{downloads}` | Sign-in code, password reset, downloads |
| `{store}`, `{logo}`, `{logo_url}`, `{color}`, `{subject}` | Everywhere |
| `{extra}` | Tracking code or download links, added by the server |

The server only replaces variables, and escapes the values. Write for mail clients: inline CSS and
tables, no style sheets, no `flex`. Order links and images need the server's `APP_HOST` set to the
public address. These variables need an OxidStore with the richer order e-mails; an older one shows
the names as text.
