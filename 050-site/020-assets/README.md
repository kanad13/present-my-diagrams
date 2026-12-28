# Website Assets (`050-site/020-assets/`)

## Purpose

Holds the stylesheet, icons, home page pictures, and social preview image copied into `dist-site/`.

## Contents

- [AGENTS.md](AGENTS.md): Rules for static site assets.
- [010-favicon.svg](010-favicon.svg): Vector site icon served at `/favicon.svg`.
- [020-site.css](020-site.css): Responsive light/dark stylesheet served at `/assets/site.css`.
- [030-og-image.png](030-og-image.png): Social preview banner (`1200x630`) served at `/og-image.png`.
- [040-apple-touch-icon.png](040-apple-touch-icon.png): Home-screen icon (`180x180`) served at `/apple-touch-icon.png`.
- [050-hero-light.png](050-hero-light.png): Home page picture for the light theme.
- [060-hero-dark.png](060-hero-dark.png): Home page picture for the dark theme.
- [070-favicon.ico](070-favicon.ico): Icon served at `/favicon.ico`, which also covers `/demo/`.
- [150-site.js](150-site.js): Progressive-enhancement script adding a light/dark theme toggle and copy buttons on code blocks, served at `/assets/site.js`.
- [160-hero-cut.jpg](160-hero-cut.jpg): Still shown before the tour video plays.
- [170-hero-cut.mp4](170-hero-cut.mp4): Home page tour video, a smaller copy of the `hero` demo video.
- [190-hero-loop.mp4](190-hero-loop.mp4): Home page intro loop: the start sentence, then the diagram that `build` makes, presented step by step.
- [200-hero-loop.jpg](200-hero-loop.jpg): Still shown before the intro loop plays.

## Videos

Run `npm run record:home` after recording the `hero` demo video. The script writes the four `hero-cut` and `hero-loop` files.

## Icon Credit

The site icon is `account_tree` from [Google Material Symbols](https://fonts.google.com/icons), under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

## Navigation

- Parent: [../README.md](../README.md)
