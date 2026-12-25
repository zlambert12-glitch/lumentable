# How it works

Lumentable is a small local web server and a set of plain web pages, shown in a Chrome or Edge app window. There is no
framework and no bundling: the files in `app` are the files that run.

```
Lumentable.exe  ->  node.exe app/server.cjs  ->  http://127.0.0.1:<port>  ->  Chrome or Edge window
                        |
                        +-- runner.cjs  ->  ai.cjs  ->  the owner's own "claude" or "codex" program
                        +-- phone.cjs   ->  cloudflared  ->  the private phone website (off by default)
```

## Where things are kept

- **The Studio folder** (`My Studio` in the user folder) holds everything the owner makes, as plain files: messages in
  `office/posts`, notes and tasks in `office/studio-data`, settings in `office/profile.json`, project files in `projects`.
- **Private values** (the scrambled passcode, tunnel key, music sign-in and money page) are in
  `%LOCALAPPDATA%\My Studio`, outside the Studio folder.
- **The program** is in `%LOCALAPPDATA%\Programs\Lumentable`.

## A message, from start to finish

1. The page posts it to `/post`. `server.cjs` saves it as a file and hands it to `runner.cjs`.
2. `runner.cjs` starts the chosen assistant through `ai.cjs`, with read-only rights, and posts the answer.
3. If the owner asked for work, the answer ends with a `START:` line, and `runner.cjs` starts a task: a plan (only if both
   assistants take part), the work, and a wrap-up. Only the work step may change files.

## Stand-in names

The pages contain the words `AideOne`, `AideTwo`, `OwnerName` and `StudioName`, and two stand-in assistant colors and one main color.
`profile.cjs` replaces them with the owner's choices each time a page is sent. Use these words in new text, and never a
real name.

## Files

| File | What it does |
|---|---|
| `server.cjs` | The local server: pages, messages, notes, tasks, projects |
| `profile.cjs` | The owner's names, colors, logo and pictures; makes a new Studio folder |
| `setup.cjs`, `setup.html`, `setup.js` | The first-run setup and the Personalize page |
| `ai.cjs`, `install-ai.ps1` | Finds, starts and installs Claude Code or Codex |
| `runner.cjs` | Turns messages into answers and tasks |
| `phone.cjs`, `door.html`, `door.js` | The phone website and its passcode page |
| `builds.cjs` | Notices saved project files, for the effects on the floor |
| `money.cjs`, `stocks.cjs`, `music.cjs` | Data for the Money and Music pages |
| `Studio.html`, `studio.js` | The page, its state, the drawer and pop-ups |
| `home.js`, `brain.js`, `floor.js` | The home screen, the brain and the studio floor |
| `progress.js` | The run bar, Tasks, History and New task |
| `look.js` | The shared look, project notes, window and message list |
| `money.js`, `music.js`, `player.js` | The Money and Music pages |
| `phone.js`, `qr.js`, `remote.js` | The phone layout, the QR code, live updates over the website |
| `voice.js`, `workspace.js` | Dictation and spoken replies; search and the project manager |

`installer/Setup.cs` is the setup window and `installer/Launcher.cs` is `Lumentable.exe`, which starts, stops and removes the
program. The scripts load in the order listed at the end of `Studio.html`, and later ones build on earlier ones.
