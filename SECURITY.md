# Security

Lumentable can start AI programs that change files on a PC, and it can open a website that leads to that PC. Security
problems are taken seriously.

## Report a problem

Please do not write about it in a public issue. On GitHub, open the **Security** tab of this repository and choose
**Report a vulnerability**. Say what can happen, how to repeat it, and which version you used.

Only the newest version gets fixes.

## What protects a Studio

- The server listens on `127.0.0.1` only. It checks the address and origin of each request, and the app's own requests
  carry a key that changes at every start.
- The phone website is off until the owner turns it on. It asks for a passcode of at least 10 characters, which is
  stored scrambled (scrypt). Five wrong tries lock it for a while.
- The passcode, the setup, the team, restoring a backup and what the assistants may do can only be changed on the PC itself.
- Only the owner's own messages start an assistant. When it answers or plans it may only read. During a task it may change files
  in the Studio folder and in folders the owner added. Claude, Gemini and other models run commands only if the owner
  allowed that; Codex runs them inside its own sandbox.
- Who is on the team and what it may do is kept outside the Studio folder, where assistants do not write.
- Lumentable never sees or stores the owner's Claude or ChatGPT sign-in.

## What it does not protect against

- The folder limit is kept by each AI program. Codex can also write in Windows' temporary folder. Commands, once allowed,
  and programs the owner adds as an assistant are not limited to any folder.
- An assistant can be misled by text in a file it reads. Keep commands off unless you need them, and keep backups.
- Other programs running under the same Windows user can read the Studio folder.
