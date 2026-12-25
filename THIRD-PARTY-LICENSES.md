# Third-party software

The code in this repository is under the [MIT License](LICENSE). It includes or is packed with the work of others:

| What | Where | License | Full text |
|---|---|---|---|
| [three.js](https://threejs.org) | `app/three.min.js` | MIT | [three.js.txt](licenses/three.js.txt) |
| [Sora](https://github.com/sora-xor/sora-font), a shortened web version | `app/sora.woff2` | SIL Open Font License 1.1 | [Sora-font.txt](licenses/Sora-font.txt) |
| [Node.js](https://nodejs.org) and the parts it contains | only in the built setup file | MIT and others | [node.txt](licenses/node.txt) |
| [cloudflared](https://github.com/cloudflare/cloudflared) | only in the built setup file | Apache License 2.0 | [cloudflared.txt](licenses/cloudflared.txt) |

`build.cjs` puts these license texts into the setup file too. If you build with another version of Node.js or
cloudflared, check that the texts in `licenses` still match it.

## Not included

- **Claude Code and Codex** are not part of this repository or the setup file. Each user installs them from their
  makers and uses their own account, under those makers' terms.
- **Spotify, CoinGecko and Massive** are only contacted if a user opens and sets up the page that needs them, with
  that user's own account or key where one is needed. Spotify's player script is loaded from Spotify.

All product names belong to their owners. This project is not made, endorsed or supported by any of them.
