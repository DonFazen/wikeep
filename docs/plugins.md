# Plugins

A plugin is a zip with two files, and a third if you want one:

- `plugin.json`: its id, name, a sentence about it, a version and an author
- `client.js`: what it does
- `style.css`: how it looks

The owner adds it in **Settings → Add-ons** and then switches it on.

A plugin runs in the browser with the access of whoever is reading, so only add ones you trust.

## A block

This one turns a code block marked `stars` into stars. It also appears in the `/` menu of the editor.

`plugin.json`

```json
{ "id": "stars", "name": "Stars", "about": "Shows a score as stars.", "version": "1.0.0", "author": "You" }
```

`client.js`

```js
export default (wikeep) => {
  wikeep.block('stars', {
    title: 'Stars',
    detail: 'A score out of five',
    sample: '4',
    draw(el, text) {
      const n = Number(text);
      if (!(n >= 0 && n <= 5)) throw new Error('Write a number from 0 to 5.');
      el.textContent = '★'.repeat(n) + '☆'.repeat(5 - n);
    },
  });
};
```

In a page:

````
```stars
4
```
````

- `el` is an empty element for you to fill. `text` is what the writer typed. A third argument has `dark`, which is true in dark mode.
- Throw an error to show the writer a message in place of the block.
- Use `textContent`, not `innerHTML`, for anything a person typed.
- Blocks also show in PDFs, slides and public links.

## An action

This adds an entry to the menu of every page:

```js
export default (wikeep) => {
  wikeep.action({
    label: 'Count words',
    run: (page) => wikeep.toast(`${page.body.split(/\s+/).length} words`),
  });
};
```

`page` has `id`, `title` and `body`. Plugins can call the [API](api.md) with `fetch('/api/…')` as the person who is signed in.

The plugins that come with Wikeep are good examples: [chart](../src/plugins/chart), [board](../src/plugins/board) and [CSV tables](../src/plugins/csv).

### Numbers in charts

In a chart block, both `Sales: 12, 9` and `Sales: 12,9` give two values, 12 and 9.
Use a dot for decimals, as in `12.9`. If a comma between digits is followed by
exactly three digits, the chart asks you to clarify. Write `1200` or `1 200`
for one thousand two hundred, and `1, 200` for two values.
