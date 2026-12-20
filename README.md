## Usage

```bash
$ npm install # or pnpm install or yarn install
```

Set `VITE_MEDIA_SERVER_URL` environment variable to the server url

In the project directory, run:

### `npm run dev`

Runs the app in the development mode.<br>
Open [http://localhost:5173](http://localhost:5173) to view it in the browser.

### `bun run preview`

Type-checks the app, builds the production bundle, and serves it at [http://localhost:4173](http://localhost:4173) by default. The preview forwards API requests and WebSocket updates to the running media server configured by `VITE_MEDIA_SERVER_URL` (default `http://localhost:6970`).

## Description

Web UI for [Media Server](https://github.com/dog4ik/media-server)

### Features

- [x] Settings
- [x] Video player
- [x] Task management
- [] Torrent client
