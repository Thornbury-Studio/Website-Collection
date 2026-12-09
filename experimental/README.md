# Experimental previews: the password gate

Private concept demos live in `templates/exp-<slug>/` and show on the hub under the **Experimental** category. They open only after a password.

## This is not security

The gate runs entirely in the visitor's browser. It is a deterrent for casual visitors, nothing more: the pages are plain static files, anyone can read `gate.js`, and anyone who knows a URL and turns off JavaScript, or fetches the file directly, sees the page. Do not put anything behind it that must stay secret.

The real, server-checked locks (the Supabase-backed `middleware.js` and `api/`) are untouched and have nothing to do with this gate.

## Add the gate to an experimental page

Put this line in `<head>` **before anything else** (directly after `<meta charset="UTF-8">`), on every HTML page of the template, sub-pages included:

```html
<script src="/experimental/gate.js" data-gate-name="Salon5"></script>
```

- Plain script, no `defer`, no `async`, no `type="module"`: it must run before the page paints.
- `data-gate-name` is the business name shown in the prompt ("Salon5 is a private concept preview...").
- The path is from the site root. If the site is ever served from a sub-folder, use a relative path instead: `../../experimental/gate.js` from `templates/exp-<slug>/index.html`, one more `../` per folder deeper.

Until the tab is unlocked, the page body is hidden (opacity 0, visibility hidden, `inert`) and the prompt sits on top, so a deep link never shows content first. After the right password the page reloads once, so its own intro runs as normal.

## How it behaves

- **Hub:** a card with the `data-gate` attribute asks for the password before it opens. Right password: the tab is unlocked and the site opens. Wrong: "That password is not right." No hint. Escape, Cancel or a click outside closes the prompt and returns focus to the card. Ctrl/Cmd/middle clicks open the new tab without asking; the page itself asks on arrival.
- **Experimental page:** the same prompt, which cannot be dismissed (there is nothing behind it to go back to). It offers "Back to the collection" instead; Escape does nothing there.
- **Unlocked state:** `sessionStorage` key `expGate.open`, so it lasts for that tab only and ends when the tab closes. It stores the password hash it was unlocked against, so changing the password locks every other tab again.
- **Keyboard:** focus starts in the password field and is trapped inside the prompt; keys do not reach the page underneath.
- **Reduced motion:** no fade, slide or shake.

## Changing the password

`experimental/admin.html` (linked as "Preview password" in the hub footer). Enter the current password, then set a new one (at least 4 characters) or reset to `0000`.

It applies **only to this browser on this device**. The password is stored as a salted SHA-256 hash (Web Crypto) in `localStorage` key `expGate.hash`. Every other browser and device keeps the default `0000`, whose salted hash ships in `gate.js` (`DEFAULT_RECORD`). To change the default for everyone, generate a new salt and hash and replace `DEFAULT_RECORD`:

```sh
node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log(s, c.createHash('sha256').update(s+':'+process.argv[1]).digest('hex'))" "new-password"
```

## Hub wiring

- Cards: `data-facet="experimental"` (EXPERIMENTAL bar, never rated, enforced by `scripts/ratings.mjs check`), `data-category="experimental"` (the Category filter), `data-gate` (the prompt).
- The hub loads `experimental/gate.js` with `data-gate-role="hub"`; `admin.html` loads it with `data-gate-role="admin"`.
- `robots.txt` disallows `/templates/exp-` and `/experimental/`. Nothing is in `sitemap.xml`.
