const fs = require('fs').promises;
const path = require('path');
const chalk = require('chalk');

/**
 * Load configuration from a file
 * @param {string} configPath - Path to the configuration file
 * @returns {Promise<Object>} - The configuration object
 */
async function loadConfig(configPath) {
  try {
    // Check if config file exists
    try {
      await fs.access(configPath);
    } catch (err) {
      console.log(chalk.yellow(`Config file not found at ${configPath}, creating default configuration`));
      return createDefaultConfig(configPath);
    }
    
    // Read and parse the config file
    const configData = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configData);
  } catch (err) {
    console.error(chalk.red(`Error loading configuration: ${err.message}`));
    console.log(chalk.yellow('Falling back to default configuration'));
    return getDefaultConfig();
  }
}

/**
 * Create default configuration file
 * @param {string} configPath - Path to save the configuration
 * @returns {Promise<Object>} - The default configuration object
 */
async function createDefaultConfig(configPath) {
  const config = getDefaultConfig();
  
  try {
    // Create directory if it doesn't exist
    const dir = path.dirname(configPath);
    await fs.mkdir(dir, { recursive: true });
    
    // Write the default config
    await fs.writeFile(configPath, JSON.stringify(config, null, 2));
    console.log(chalk.green(`Created default configuration at ${configPath}`));
  } catch (err) {
    console.error(chalk.red(`Failed to create default config: ${err.message}`));
  }
  
  return config;
}

/**
 * Get the default configuration
 * @returns {Object} - The default configuration object
 */
function getDefaultConfig() {
  return {
    port: 8080,
    algorithm: 'round-robin',
    timeout: 30000,
    backends: [
      {
        url: 'http://localhost:3000',
        weight: 1
      },
      {
        url: 'http://localhost:3001',
        weight: 1
      }
    ],
    healthCheck: {
      enabled: true,
      path: '/health',
      interval: 10000,
      timeout: 5000,
      unhealthyThreshold: 2,
      healthyThreshold: 2
    },
    stats: {
      enabled: true,
      interval: 60000
    }
  };
}

module.exports = { loadConfig };