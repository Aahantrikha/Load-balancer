const http = require('http');
const httpProxy = require('http-proxy');
const chalk = require('chalk');
const { createBalancer } = require('./balancer');
const { startHealthChecker } = require('./health-checker');
const { StatsCollector } = require('./stats');

/**
 * Starts the HTTP load balancer
 * @param {Object} config - Configuration object
 */
function startLoadBalancer(config) {
  // Create a new proxy server
  const proxy = httpProxy.createProxyServer({});
  
  // Create a balancer instance
  const balancer = createBalancer(config.algorithm || 'round-robin');
  
  // Initialize statistics collector
  const stats = new StatsCollector();
  
  // Initialize backend servers
  const backends = config.backends.map(backend => ({
    url: backend.url,
    weight: backend.weight || 1,
    healthy: true,
    stats: {
      requests: 0,
      errors: 0,
      responseTime: 0
    }
  }));
  
  // Add backends to the balancer
  backends.forEach(backend => balancer.addBackend(backend));
  
  // Start health checker if enabled
  if (config.healthCheck && config.healthCheck.enabled !== false) {
    const healthChecker = startHealthChecker(backends, config.healthCheck || {});
    
    // Update backend health status when health check completes
    healthChecker.on('health', (url, isHealthy) => {
      const backend = backends.find(b => b.url === url);
      if (backend) {
        const prevStatus = backend.healthy;
        backend.healthy = isHealthy;
        
        if (prevStatus !== isHealthy) {
          if (isHealthy) {
            console.log(chalk.green(`✓ Backend ${url} is now healthy`));
          } else {
            console.log(chalk.red(`✗ Backend ${url} is now unhealthy`));
          }
        }
      }
    });
  }
  
  // Handle proxy errors
  proxy.on('error', (err, req, res) => {
    const requestId = req.headers['x-request-id'] || 'unknown';
    console.error(chalk.red(`[${requestId}] Proxy error:`, err.message));
    
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Proxy Error');
    }
  });
  
  // Create HTTP server
  const server = http.createServer((req, res) => {
    const startTime = Date.now();
    const requestId = generateRequestId();
    
    // Add request ID header
    req.headers['x-request-id'] = requestId;
    
    // Log the request
    console.log(chalk.blue(`[${requestId}] ${req.method} ${req.url}`));
    
    // Get a backend server
    const backend = balancer.getBackend(backends.filter(b => b.healthy));
    
    if (!backend) {
      console.error(chalk.red(`[${requestId}] No healthy backends available`));
      res.writeHead(503, { 'Content-Type': 'text/plain' });
      res.end('No backends available');
      return;
    }
    
    // Update statistics
    backend.stats.requests++;
    stats.recordRequest();
    
    // Set up response handling for statistics
    const originalWriteHead = res.writeHead;
    res.writeHead = function() {
      const responseTime = Date.now() - startTime;
      backend.stats.responseTime = 
        (backend.stats.responseTime * (backend.stats.requests - 1) + responseTime) / 
        backend.stats.requests;
      
      stats.recordResponse(responseTime);
      originalWriteHead.apply(res, arguments);
    };
    
    // Proxy the request
    console.log(chalk.cyan(`[${requestId}] Routing to ${backend.url}`));
    
    proxy.web(req, res, { 
      target: backend.url,
      timeout: config.timeout || 30000
    }, err => {
      if (err) {
        backend.stats.errors++;
        stats.recordError();
      }
    });
  });
  
  // Start the server
  const port = config.port || 8080;
  server.listen(port, () => {
    console.log(chalk.green(`Load balancer started on port ${port}`));
    
    if (backends.length === 0) {
      console.warn(chalk.yellow('Warning: No backend servers configured'));
    } else {
      console.log(chalk.green(`Configured backends (${backends.length}):`));
      backends.forEach(backend => {
        console.log(chalk.green(`  - ${backend.url} (weight: ${backend.weight})`));
      });
    }
    
    // Print load balancing algorithm
    console.log(chalk.green(`Load balancing algorithm: ${config.algorithm || 'round-robin'}`));
    
    // Start periodic stats reporting
    if (config.stats && config.stats.enabled !== false) {
      const interval = (config.stats && config.stats.interval) || 60000;
      setInterval(() => {
        printStats(stats, backends);
      }, interval);
    }
  });
  
  // Handle server shutdown
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\nShutting down load balancer...'));
    server.close(() => {
      console.log(chalk.yellow('HTTP server closed'));
      process.exit(0);
    });
    
    // Force exit after timeout
    setTimeout(() => {
      console.log(chalk.red('Forced shutdown after timeout'));
      process.exit(1);
    }, 5000);
  });
  
  return server;
}

/**
 * Generates a unique request ID
 */
function generateRequestId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

/**
 * Prints current statistics
 */
function printStats(stats, backends) {
  console.log(chalk.yellow('--- Load Balancer Statistics ---'));
  console.log(chalk.yellow(`Total requests: ${stats.totalRequests}`));
  console.log(chalk.yellow(`Request rate: ${stats.requestRate.toFixed(2)} req/sec`));
  console.log(chalk.yellow(`Average response time: ${stats.avgResponseTime.toFixed(2)} ms`));
  console.log(chalk.yellow(`Error rate: ${(stats.errorRate * 100).toFixed(2)}%`));
  
  console.log(chalk.yellow('\nBackend Statistics:'));
  backends.forEach(backend => {
    const healthStatus = backend.healthy ? 
      chalk.green('healthy') : chalk.red('unhealthy');
    
    console.log(chalk.cyan(`  ${backend.url} (${healthStatus}):`));
    console.log(chalk.cyan(`    Requests: ${backend.stats.requests}`));
    console.log(chalk.cyan(`    Errors: ${backend.stats.errors}`));
    console.log(chalk.cyan(`    Avg response time: ${backend.stats.responseTime.toFixed(2)} ms`));
  });
  console.log(chalk.yellow('-------------------------------'));
}

module.exports = { startLoadBalancer };