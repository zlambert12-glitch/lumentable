# How it works

Lumentable is a small local web server and a set of plain web pages, shown in a Chrome or Edge app window. There is no
framework and no bundling: the files in `app` are the files that run.

```
Lumentable.exe  ->  node.exe app/server.cjs  ->  http://127.0.0.1:<port>  ->  Chrome or Edge window
                        |
                        +-- runner.cjs  ->  agents.cjs  ->  ai.cjs  ->  the owner's own "claude", "codex" or "gemini" program
                        +-- phone.cjs   ->  cloudflared  ->  the private phone website (off by default)
```

## Where things are kept

- **The Studio folder** (`My Studio` in the user folder) holds everything the owner makes, as plain files: messages in
  `office/posts`, notes and tasks in `office/studio-data`, settings in `office/profile.json`, project files in `projects`.
- **The team and what it may do** (`team.json`) and **private values** (the scrambled passcode, tunnel key, music sign-in and money page) are in
  `%LOCALAPPDATA%\My Studio`, outside the Studio folder. `office/profile.json` only holds a plain copy of the team, so an
  assistant that edits it gains nothing.
- **The program** is in `%LOCALAPPDATA%\Programs\Lumentable`.

## A message, from start to finish

1. The page posts it to `/post`. `server.cjs` saves it as a file and hands it to `runner.cjs`.
2. `runner.cjs` starts the chosen assistant through `ai.cjs`, with read-only rights, and posts the answer.
3. If the owner asked for work, the answer ends with a `START-` line that carries a code made for that one question, and `runner.cjs` starts a task: a plan (only if more than
   one assistant takes part), the work, and a wrap-up. Only the work step may change files, in the Studio folder and the folders the
   owner allowed.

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
| `agents.cjs` | What an assistant can run on, and the file tools for models without a program of their own |
| `ai.cjs`, `install-ai.ps1` | Finds, starts and installs the AI programs |
| `team.js`, `figures.js`, `figure-icons.js` | The Team page and the assistants' figures |
| `today.js` | The Today page |
| `backup.cjs`, `backup.js` | The daily backup and its page |
| `runner.cjs` | Turns messages into answers and tasks |
| `phone.cjs`, `door.html`, `door.js` | The phone website and its passcode page |
| `builds.cjs` | Notices saved project files, for the effects on the floor |
| `money.cjs`, `stocks.cjs`, `live.cjs`, `music.cjs` | Data for the Money and Music pages |
| `Studio.html`, `studio.js` | The page, its state, the drawer and pop-ups |
| `home.js`, `brain.js`, `floor.js` | The home screen, the brain and the studio floor |
| `progress.js` | The run bar, Tasks, History and New task |
| `look.js` | The shared look, project notes, window and message list |
| `money.js`, `music.js`, `player.js` | The Money and Music pages |
| `phone.js`, `qr.js`, `remote.js` | The phone layout, the QR code, live updates over the website |
| `voice.js`, `workspace.js` | Dictation and spoken replies; search and the project manager |

`installer/Setup.cs` is the setup window and `installer/Launcher.cs` is `Lumentable.exe`, which starts, stops and removes the
program. The scripts load in the order listed at the end of `Studio.html`, and later ones build on earlier ones.
