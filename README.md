# Commitmas Tree

English | [日本語](README.ja.md)

Enter a GitHub username, and a pixel-art Christmas tree grows from that person's contributions this year.

- The more you contribute, the taller the tree grows and the more decorations it gets.
- Open the presents under the tree to see your stats for the year.
- Regrow the tree in a new shape, or save it as a PNG.
- Share it on X, and the post shows a card with your tree.

## Getting started

Put a GitHub token in `.env.local`, then start the dev server.

```bash
GITHUB_TOKEN=github_pat_xxxxxxxx
```

```bash
npm install
npm run dev
```

When you deploy somewhere other than Vercel, set `SITE_URL` (e.g. `https://example.com`) so the image on shared cards gets the right URL.

## Fonts

The images on shared cards use [DotGothic16](https://github.com/fontworks-fonts/DotGothic16) in `assets/fonts/`, licensed under the [SIL Open Font License 1.1](assets/fonts/OFL.txt).

## Disclaimer

This is an independent project and is not affiliated with or endorsed by GitHub.
