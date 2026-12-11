# Central Farmers Supply — demo

A simple register demo for Central Farmers Supply, a family farm and feed store in Greensburg, Kentucky. It is built to show the owner, on a laptop, that the counter can ring a sale without him standing over it, and that he can check the day from home.

Two screens:

- **Checkout** — search by any word (not the exact shelf name), scan several barcodes in a row, and change quantities with big + and − buttons.
- **Owner view** — today’s total, top sellers, low stock, a reorder list by supplier, and an end-of-day summary he could text or email.

Prices, stock, and sales are **example data**, not the real store. The browser saves what you do on this computer. Nothing is sent to a server. **Reset demo** puts the sample shelves and sample sales back. If you open it on a new day, it starts from the sample data again.

## Open it on this computer

No install and no build. Open `index.html`.

On a Mac, double-click `index.html` in Finder, or from Terminal in this folder:

```sh
open index.html
```

Use the same browser for the whole demo. The saved sales stay in that browser.

## Put it on GitHub Pages

These files sit in the root of `main`, so GitHub Pages can host them free.

1. Push the `main` branch to GitHub.
2. Open the repository **Settings**.
3. Click **Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose branch **main** and folder **/ (root)**.
6. Save.

After a minute, GitHub shows a site URL like `https://<user>.github.io/<repository>/`.

The empty `.nojekyll` file tells GitHub Pages to publish these files as they are.
