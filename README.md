# Simple HTTP Load Balancer

A lightweight HTTP load balancer inspired by HAProxy but with minimal functionality. This project provides a simple yet effective way to distribute HTTP traffic across multiple backend servers.

## Live Demo

- **Singapore preview:** https://aahan-load-balancer-asia.onrender.com`r`n- **Existing demo:** https://aahan-load-balancer-demo.onrender.com
- **Support:** [aahantrikha19@gmail.com](mailto:aahantrikha19@gmail.com)

This free demo bundles sample upstreams in one service. It demonstrates request distribution and is not a production multi-service load balancer.

## Features

- HTTP request distribution across multiple backend servers
- Multiple load balancing algorithms (round-robin, least-connections, weighted)
- Health checking to detect and avoid unhealthy backends
- Request tracking and statistics
- Configurable via JSON configuration file
- Color-coded console output for easy monitoring

## Installation

```bash
npm install
```

## Usage

Start the load balancer with default configuration:

```bash
npm start
```

Use a custom configuration file:

```bash
node index.js --config ./config/custom.json
```

Specify a custom port:

```bash
node index.js --port 9090
```

## Configuration

The load balancer is configured using a JSON file. Here's an example configuration:

```json
{
  "port": 8080,
  "algorithm": "round-robin",
  "timeout": 30000,
  "backends": [
    {
      "url": "http://localhost:3000",
      "weight": 1
    },
    {
      "url": "http://localhost:3001",
      "weight": 2
    }
  ],
  "healthCheck": {
    "enabled": true,
    "path": "/health",
    "interval": 10000,
    "timeout": 5000,
    "unhealthyThreshold": 2,
    "healthyThreshold": 2
  },
  "stats": {
    "enabled": true,
    "interval": 60000
  }
}
```

### Configuration Options

- `port`: The port the load balancer listens on
- `algorithm`: Load balancing algorithm (round-robin, least-connections, weighted)
- `timeout`: Timeout for proxied requests in milliseconds
- `backends`: Array of backend servers
  - `url`: URL of the backend server
  - `weight`: Weight for weighted algorithms (default: 1)
- `healthCheck`: Health check configuration
  - `enabled`: Enable/disable health checks
  - `path`: Path to check on backend servers
  - `interval`: Interval between health checks in milliseconds
  - `timeout`: Timeout for health check requests
  - `unhealthyThreshold`: Number of consecutive failures before marking a backend as unhealthy
  - `healthyThreshold`: Number of consecutive successes before marking a backend as healthy
- `stats`: Statistics configuration
  - `enabled`: Enable/disable statistics
  - `interval`: Interval for printing statistics in milliseconds

## Testing

To test the load balancer, you can run multiple backend servers on different ports. For example, using simple HTTP servers:

In one terminal:
```bash
npx http-server -p 3000
```

In another terminal:
```bash
npx http-server -p 3001
```

Then start the load balancer:
```bash
npm start
```

Now you can access http://localhost:8080 in your browser, and the load balancer will distribute requests between your backend servers.

## Architecture

The load balancer consists of several components:

1. **HTTP Server**: Accepts incoming requests and forwards them to backend servers
2. **Balancer**: Implements load balancing algorithms to select the appropriate backend
3. **Health Checker**: Monitors backend servers to detect failures
4. **Stats Collector**: Tracks statistics about requests and responses
5. **Config Loader**: Loads and validates configuration

## License

MIT