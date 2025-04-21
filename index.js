const { startLoadBalancer } = require('./lib/server');
const { loadConfig } = require('./lib/config');
const { parseArgs } = require('./lib/cli');

// Main entry point
async function main() {
  try {
    // Parse command line arguments
    const options = parseArgs(process.argv.slice(2));
    
    // Load configuration
    const config = await loadConfig(options.config || './config/default.json');
    
    // Start the load balancer
    startLoadBalancer(config);
  } catch (error) {
    console.error('Failed to start load balancer:', error.message);
    process.exit(1);
  }
}

// Run the application
main();