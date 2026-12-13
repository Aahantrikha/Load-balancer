# Simple HTTP Load Balancer

A small Node.js HTTP reverse proxy that selects a backend for each incoming request, forwards the request with `http-proxy`, and reports basic traffic statistics in the console. Its default configuration listens on port `8080` and routes between two local backends on ports `3000` and `3001`.

This is a learning project, not a production load balancer. It has no TLS listener, authentication, configuration schema validation, or automated test suite. The `least-connections` option is based on cumulative request counts rather than active connections; `ip-hash` is not implemented.

## Features in the current code

- Round-robin and weighted round-robin backend selection.
- A simplified least-requests selector.
- Optional periodic HTTP health checks; unhealthy backends are omitted from selection and requests return `503` when none are available.
- Per-backend counters and periodic process-level request/error/latency output.
- JSON configuration and a `--config` command-line option.
- A `--help` option and small local backend helpers for manual proxy demos.

## Request flow

```mermaid
flowchart LR
  client[HTTP client] --> listener[Node HTTP listener\nport from config]
  listener --> selector[Backend selector]
  health[Periodic health checker] -->|health state| selector
  selector --> proxy[http-proxy]
  proxy --> backend1[Backend A]
  proxy --> backend2[Backend B]
  listener --> stats[In-memory request stats]
  stats --> logs[Console summary]
  config[JSON config] --> listener
  config --> selector
  config --> health
```

`index.js` loads a JSON configuration through `lib/config.js` and starts `lib/server.js`. The server creates backend state, connects health-check changes to that state, selects among healthy entries via `lib/balancer.js`, proxies the original request, and records aggregate and per-backend counters. The health checker sends GET requests to each backend's configured health path and changes state after the configured consecutive success/failure thresholds.

## Requirements

- Node.js
- npm

## Install and run

```sh
npm install
npm start
```

The default configuration in `config/default.json` uses port `8080`, round-robin, a 30-second proxy timeout, two local backends, health checks at `/health`, and console statistics every minute. Start the included backend helpers in a second terminal before sending traffic:

```sh
npm run test-backends
```

Then visit `http://localhost:8080`. The helper servers listen on ports `3000` and `3001`, answer `/health`, and identify which backend handled a request. Stop the helpers and load balancer with Ctrl+C.

To use a different configuration file:

```sh
node index.js --config ./config/custom.json
```

Set the listener port in that JSON file. Although the CLI parser advertises `--port`, `index.js` does not apply the parsed override, so `node index.js --port 9090` still uses the config file's `port`.

## Configuration

`config/default.json` is the working example:

| Key | Purpose |
|---|---|
| `port` | Incoming HTTP listener port |
| `algorithm` | `round-robin`, `weighted`, or `least-connections` (implemented as least cumulative requests) |
| `timeout` | Proxy timeout passed to `http-proxy` |
| `backends` | Backend URL and optional weight for each target |
| `healthCheck.enabled` | Set `false` to disable periodic checks |
| `healthCheck.path` | GET path used for backend checks |
| `healthCheck.interval` / `timeout` | Check cadence and per-check timeout in milliseconds |
| `healthCheck.unhealthyThreshold` / `healthyThreshold` | Consecutive results required to change health state |
| `stats.enabled` / `interval` | Enable console summaries and set their interval in milliseconds |

Each backend should return a 2xx response from the configured health path. Configuration is parsed as JSON but is not validated against a schema. If the configured file is missing, the loader attempts to create a default file at that path; malformed or unreadable configuration falls back to in-memory defaults.

## Development and test helpers

- `npm run test-backends` starts two sample HTTP servers; it is a demo helper, not a test suite.
- `test/test-server.js [port] [name]` starts one sample backend.
- `npm test` is a placeholder in `package.json` and exits with “no test specified.”
- The `ip-hash` branch in the selector references an unimplemented function; do not configure it.

## License

`package.json` declares MIT, but a separate LICENSE file is not present. Add or verify the license text with the repository owner before relying on that metadata for reuse.

