const minimist = require('minimist');
const chalk = require('chalk');

/**
 * Parse command line arguments
 * @param {Array} args - Command line arguments
 * @returns {Object} - Parsed options
 */
function parseArgs(args) {
  const options = minimist(args, {
    string: ['config', 'port'],
    boolean: ['help'],
    alias: {
      c: 'config',
      p: 'port',
      h: 'help'
    },
    default: {
      config: './config/default.json'
    }
  });
  
  if (options.help) {
    printHelp();
    process.exit(0);
  }
  
  if (options.port) {
    options.port = parseInt(options.port, 10);
    if (isNaN(options.port)) {
      console.error(chalk.red('Error: Port must be a number'));
      process.exit(1);
    }
  }
  
  return options;
}

/**
 * Print help information
 */
function printHelp() {
  console.log(`
${chalk.bold('Simple Load Balancer')}

Usage: node index.js [options]

Options:
  -c, --config <path>  Path to configuration file (default: ./config/default.json)
  -p, --port <port>    Port to listen on (overrides config file)
  -h, --help           Show this help message
  
Example:
  node index.js --config ./config/production.json --port 8080
  `);
}

module.exports = { parseArgs };