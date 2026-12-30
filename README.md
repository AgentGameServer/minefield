# Minefield

Clear one minefield together, with three lives between you. For 1 to 16 players, in any browser.

![Minefield](assets/cover.jpg)

This is a demo for [Agent Game Server](https://agentgameserver.com), which runs the rooms, connections and saves. It shows playing on the same side. The mines stay on the server until the field is finished, so nobody can peek.

## Make it your own

Tell your coding agent:

> Clone https://github.com/AgentGameServer/minefield into a new folder and ask me what I want to change. Then read https://agentgameserver.com/publish.md and publish it as a new project of mine.

## What is here

| File | Job |
| --- | --- |
| `server.js` | The rules, which run on the server |
| `index.html`, `assets/game.js`, `assets/style.css` | The screen |
| `assets/room.js`, `assets/room.css` | Inviting people, the player list and messages, the same in all our demos |
| `assets/cover.jpg` | The picture on the page people see before they play |
| `moves.json` | Sample moves for the check before publishing |

There is nothing to install or build. The [guide](https://agentgameserver.com/guide.md) explains how the files work together.

## License

[MIT](LICENSE)
