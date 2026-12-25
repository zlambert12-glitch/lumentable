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
- The passcode, the setup and what the assistants may do can only be changed on the PC itself.
- Only the owner's own messages start an assistant. When it answers or plans it may only read. During a task it may change files,
  and it may run commands only if the owner allowed that.
- Lumentable never sees or stores the owner's Claude or ChatGPT sign-in.

## What it does not protect against

- An assistant can be misled by text in a file it reads. Keep commands off unless you need them, and keep backups.
- Other programs running under the same Windows user can read the Studio folder.
