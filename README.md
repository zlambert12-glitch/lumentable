# Lumentable

> **Early test version (0.1.0).** Expect rough edges, and keep a backup of anything you put in it. Bug reports are welcome.

**A home for your projects and two AI assistants, on your own Windows PC.**

Talk or type to your assistants, give them work, and watch it happen on a live 3D studio floor. Lumentable uses the
Claude Code or Codex program you already have, with your own account. There is no Lumentable server and no Lumentable account.

![The home screen: a glowing brain made of your projects, with one place to type or talk](docs/home.jpg)

## What it does

- **Talk or type.** Ask a question in any room, or ask for work and an assistant starts on it.
- **Tasks in three steps.** Two assistants can plan, work and wrap up together, and you see which step they are on.
- **A studio floor.** The current project floats over the table and is rebuilt piece by piece while work is going on.
- **Notes per project**, linked to each other and shown as a brain you can fly into. They are plain Markdown files.
- **Your look.** Choose the names, logo, colors and pictures of your Studio and both assistants.
- **On your phone**, if you turn it on: the same Studio on a private website behind a passcode.
- **Extras:** a Spotify page, a money page for tracking only, and a picture viewer.

| The studio floor | Tasks |
|---|---|
| ![The studio floor with two assistants at a round table and a project floating above it](docs/floor.jpg) | ![The tasks screen](docs/tasks.jpg) |
| **Setup** | **Personalize** |
| ![The assistants step of the setup](docs/setup.jpg) | ![The Personalize page](docs/personalize.jpg) |

## Install

You need Windows 10 or 11 (64-bit), Chrome or Edge, and your own Claude or ChatGPT account that can use Claude Code
or Codex.

1. Download `Lumentable Setup.exe` from the **Releases** page of this repository. If there is no release yet,
   [build it yourself](#build-it-yourself).
2. Open it and choose **Install**. It needs no administrator rights.
3. Lumentable opens and asks for your name, your AI account and your assistants. Only your name is required.

The setup file is not signed yet, so Windows may say "Windows protected your PC". Only continue if you downloaded it
from this repository or built it yourself: **More info**, then **Run anyway**.

[GUIDE.txt](GUIDE.txt) covers the phone website, updating, removing, and where your files are.

## Know before you use it

- **The assistants read, and during tasks change, files in your Studio folder.** Running commands is off unless you
  allow it. Turn it on only if you are comfortable with an AI running programs on your PC. Keep a backup.
- **What you send goes to your AI provider.** Messages and the files an assistant reads go to Anthropic or OpenAI
  through your own account, and count toward your own limits.
- **Your AI account has its own rules.** Whether a plan may be used through an app like this is up to Anthropic and
  OpenAI, and their terms can change. Read them, and use an API key where they ask for one.
- **The phone website goes through Cloudflare.** It is off until you turn it on. Anyone with your passcode can use
  your Studio, so choose a long one and never share it.

## Build it yourself

You need Windows, [Node.js](https://nodejs.org) 24 or newer from the official installer, and `cloudflared`. There are no
packages to install.

1. Download `cloudflared-windows-amd64.exe` from
   [Cloudflare's releases](https://github.com/cloudflare/cloudflared/releases) and save it as `vendor\cloudflared.exe`.
2. Run:

   ```
   node build.cjs
   ```

3. The result is `out\Lumentable Setup.exe`.

[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) explains the code. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to test
and send a change.

## Help

- Something is broken: open an issue with the **Bug report** form.
- A security problem: please do not open an issue. See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Software by others is listed in [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Lumentable is an independent project. It is not made, endorsed or supported by Anthropic, OpenAI, Spotify or Cloudflare.
