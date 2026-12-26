<h1 align="center"><img src="docs/page/banner.jpg" width="100%" alt="Lumentable: a home for your projects and your AI assistants"></h1>

<p align="center">
Talk or type to your assistants, give them work, and watch it happen on a live 3D studio floor.<br>
On your own Windows PC, with the Claude or ChatGPT account you already have.
</p>

<p align="center">
<a href="../../releases/tag/v0.2.0"><img src="docs/page/download.svg" width="330" alt="Download for Windows"></a><br>
<sub><b>Early test version 0.2.0</b> · Windows 10 or 11 · free and open source</sub>
</p>

> [!NOTE]
> Expect rough edges, and keep a backup of anything you put in it. The setup file is not signed yet, so Windows may
> show a warning. [Install](#install) explains what to do.

<h3 id="a-look-inside"><img src="docs/page/look.svg" width="100%" alt="A look inside"></h3>

![The home screen: a glowing brain made of your projects, with one place to type or talk](docs/home.jpg)

<p align="center"><sub><b>Home.</b> Your projects are the lights in the brain. Say what you need, or type it.</sub></p>

![Four project rooms, each in its own color with its own shape floating over the table](docs/rooms.jpg)

<p align="center"><sub><b>The studio floor.</b> Every project gets its own color and its own hologram.</sub></p>

| The whole floor | Tasks |
|:---:|:---:|
| ![The studio floor with four assistants at a round table and a project floating above it](docs/floor.jpg) | ![The tasks screen, with next up on the left and finished work on the right](docs/tasks.jpg) |
| **Setup** | **Team** |
| ![The assistants step of the setup](docs/setup.jpg) | ![The Team page, where each assistant gets a name, a figure and an AI](docs/team.jpg) |

<h3 id="what-it-does"><img src="docs/page/does.svg" width="100%" alt="What it does"></h3>

- **Talk or type.** Ask a question in any room, or ask for work and an assistant starts on it.
- **Your team.** Start with two assistants and add more. Each can run on Claude, ChatGPT, Gemini, another model or a
  program of your own, and can choose its own figure.
- **Tasks in three steps.** Assistants can plan, work and wrap up together, and you see which step they are on.
- **Today.** To-dos from your notes, the shape of your day, and a morning brief when you ask for one.
- **Backups** once a day on your PC, with a page to bring one back.
- **A studio floor.** The current project floats over the table and is rebuilt piece by piece while work is going on.
- **Notes per project**, linked to each other and shown as a brain you can fly into. They are plain Markdown files.
- **Your look.** Choose the names, logo, colors and pictures of your Studio and your assistants.
- **On your phone**, if you turn it on: the same Studio on a private website behind a passcode.
- **Extras:** a Spotify page, a money page for tracking only, and a picture viewer.

Lumentable starts the AI program on your PC, such as Claude Code or Codex, with your own account. There is no Lumentable server and no
Lumentable account.

<h3 id="install"><img src="docs/page/install.svg" width="100%" alt="Install"></h3>

You need Windows 10 or 11 (64-bit), Chrome or Edge, and your own Claude or ChatGPT account that can use Claude Code
or Codex.

1. Download **Lumentable.Setup.exe** from the [release page](../../releases/tag/v0.2.0), or
   [build it yourself](#build-it-yourself).
2. Open it and choose **Install**. It needs no administrator rights.
3. Lumentable opens and asks for your name, your AI account and your assistants. Only your name is required.

The setup file is not signed yet, so Windows may say "Windows protected your PC". Only continue if you downloaded it
from this repository or built it yourself: **More info**, then **Run anyway**.

[GUIDE.txt](GUIDE.txt) covers the phone website, updating, removing, and where your files are.

<h3 id="know-before-you-use-it"><img src="docs/page/know.svg" width="100%" alt="Know before you use it"></h3>

- **Assistants change files in your Studio folder only.** If a task needs another folder they ask, and you can allow it
  under Personalize. Two exceptions: Codex can also write in Windows' temporary folder, and a program you add yourself
  is not limited.
- **Running commands is off** for Claude, Gemini and other models unless you allow it. Codex runs them inside its own
  sandbox. Commands you allow are not limited to the folder, so turn it on only if you are comfortable with that.
- **Keep a backup** of anything important on another drive.
- **What you send goes to your AI provider.** Messages and the files an assistant reads go to the service that
  assistant runs on, such as Anthropic, OpenAI or Google, through your own account, and count toward your own limits.
- **Your AI account has its own rules.** Whether a plan may be used through an app like this is up to its
  provider, and terms can change. Read them, and use an API key where they ask for one.
- **The phone website goes through Cloudflare.** It is off until you turn it on. Anyone with your passcode can use
  your Studio, so choose a long one and never share it.

<h3 id="build-it-yourself"><img src="docs/page/build.svg" width="100%" alt="Build it yourself"></h3>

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

<h3 id="help"><img src="docs/page/help.svg" width="100%" alt="Help"></h3>

- Something is broken: open an issue with the **Bug report** form.
- A security problem: please do not open an issue. See [SECURITY.md](SECURITY.md).

<h3 id="license"><img src="docs/page/license.svg" width="100%" alt="License"></h3>

[MIT](LICENSE). Software by others is listed in [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Lumentable is an independent project. It is not made, endorsed or supported by Anthropic, OpenAI, Google, Spotify or Cloudflare.
