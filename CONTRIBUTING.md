# Contributing

Bug reports, ideas and code are all welcome.

## Report a bug

Open an issue with the **Bug report** form. Before you post, take out names, project details, passcodes, keys and the
address of your phone website, also from pictures.

## Suggest something

Open an issue with the **Idea** form and say what you are trying to do. For a bigger change, please do this before you
write the code, so nobody does work that does not fit.

## Change the code

1. Fork the repository and make a branch.
2. Build it. The README has the steps.
3. Make one change at a time and keep it small.
4. Run the tests:

   ```
   npm test
   npm run test:screens
   ```

   `npm test` installs two throwaway copies with stand-ins for the AI programs and checks that neither can see the
   other. `npm run test:screens` clicks through the app in a hidden Chrome and saves pictures in `out\screens`. Run
   them one after the other, after a build. Neither touches a Studio you already use, and neither uses your AI account.
5. Open a pull request. Say what changed and how you tested it, with a picture if it changes a screen.

## House rules for the code

- **No packages.** The app uses only Node.js, three.js and what the browser offers.
- **Plain words** on every screen. No error codes without a sentence that says what to do.
- **Local first.** The server listens on this PC only. Do not add tracking, accounts or a shared server.
- **Never read or store an AI sign-in.** Lumentable starts the owner's own program and nothing more.
- **Text from outside is never code.** Escape everything that comes from a message, note, file or name.
- Respect the Windows setting for reduced motion.

Only send work you made yourself or may share under the [MIT License](LICENSE). By sending it, you agree that it is
shared under that license. Do not add names, characters, art or music from games, films or other brands.

Please be kind. Comments that insult or harass people are removed.
