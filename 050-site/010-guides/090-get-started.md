---
slug: get-started
order: 9
nav: Get started
title: Get started with one sentence | PresentMyDiagrams
description: Give your AI assistant one sentence and get a diagram you can click through and present, in one offline HTML file.
h1: Make your first diagram
lead: Open your project in your AI assistant and give it one sentence. You need Node.js 22.12 or newer.
---

## Ask your assistant

```
Run npx -y present-my-diagrams@latest and follow its instructions to draw how our checkout works.
```

Change the last words to what you want drawn. There is nothing to install first. The assistant reads your project, writes the diagram, builds the page, and tells you where it is.

## Choose your assistant

Works with Claude, ChatGPT, Gemini, Copilot, and local models and harnesses. The assistant must be able to run commands in your project folder.

| You use       | Open your project in                                     |
| :------------ | :------------------------------------------------------- |
| Claude        | Claude Code                                              |
| ChatGPT       | Codex                                                    |
| Gemini        | Antigravity CLI                                          |
| Copilot       | Copilot agent mode in your editor, or Copilot CLI        |
| A local model | A coding harness that can run commands in your project   |

## What you get

```
your-project/
└── presentmydiagrams/
    ├── 010-checkout.json
    ├── 020-refunds.json
    ├── index.html
    ├── README.md
    └── .gitignore
```

- **Your diagrams:**
  - Each `.json` file is one diagram. Commit these files to Git, so changes show in pull requests.
  - Ask for another diagram the same way. It gets its own file, so no diagram replaces another.
- **The page:**
  - Open `index.html` in Chrome or Safari, present from it, or send it to someone.
  - It holds your diagrams only.
  - It opens on the first one. The assistant adds a card there for each later diagram.
  - A card or the **Diagrams** list at the top opens the others.
  - Git ignores it, because a build writes it again.

## More things to ask

Start each request with `Run npx -y present-my-diagrams@latest and follow its instructions to`.

| Goal                   | End the sentence with                                                    |
| :--------------------- | :----------------------------------------------------------------------- |
| Explain existing code  | *map our sign-in flow from src/auth/ as slides.*                         |
| Reveal step by step    | *walk through our release process one step at a time.*                   |
| Follow an example      | *draw our cloud setup, like its 040-multi-az-vpc example.*               |
| Change a diagram       | *add a loyalty service to our checkout diagram.*                         |
| Add another diagram    | *also draw how refunds work.*                                            |
| Add a level of detail  | *let readers click the database card to see its tables.*                 |
| Make a PDF             | *export our checkout slides as a PDF.*                                   |

@video(ai-update "Ask in plain words. Your assistant updates the diagram, arranges it, and opens the new card.")

## Save a picture

Open `presentmydiagrams/index.html`, select **Settings**, and select **Picture (PNG)** or **Drawing you can edit (SVG)**. No command is needed.

## Commands

Your assistant runs these. You can run them too. Each one starts with `npx -y present-my-diagrams@latest`.

| Command             | What it does                                                             |
| :------------------ | :----------------------------------------------------------------------- |
| (nothing)           | Prints the steps for an assistant                                        |
| `guide`             | Prints the drawing rules                                                 |
| `example [name]`    | Lists the examples, or prints one                                        |
| `build`             | Checks and arranges your diagrams, writes the page, and checks how it looks |
| `export-pdf <id>`   | Writes one diagram or deck to `presentmydiagrams/<id>.pdf`               |
| `layout [id]`       | Arranges the cards without building                                      |
| `check`             | Checks your files. New cards need `build` or `layout` first              |
| `--dir <path>`      | Uses the diagrams of another project folder                              |

## Change the viewer

Clone the source repository when you want to change how diagrams look or work.

```
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

Open `dist/index.html` to see the examples.

## Your data

PresentMyDiagrams sends your diagrams nowhere and needs no account. Your computer arranges, draws, and checks them.
