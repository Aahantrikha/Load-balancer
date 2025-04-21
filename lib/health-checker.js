const http = require('http');
const https = require('https');
const { EventEmitter } = require('events');
const chalk = require('chalk');

/**
 * Starts a health checker for the backends
 * @param {Array} backends - List of backend servers
 * @param {Object} options - Health check options
 * @returns {EventEmitter} - Emitter for health status changes
 */
function startHealthChecker(backends, options = {}) {
  const emitter = new EventEmitter();
  
  // Default options
  const config = {
    path: options.path || '/',
    interval: options.interval || 10000,
    timeout: options.timeout || 5000,
    unhealthyThreshold: options.unhealthyThreshold || 2,
    healthyThreshold: options.healthyThreshold || 2
  };
  
  // Health counters for each backend
  const healthCounters = {};
  
  // Initialize health counters
  backends.forEach(backend => {
    healthCounters[backend.url] = {
      healthy: 0,
      unhealthy: 0,
      lastStatus: true
    };
  });
  
  // Start the health check interval
  const intervalId = setInterval(() => {
    backends.forEach(backend => {
      checkBackendHealth(backend.url, config)
        .then(isHealthy => {
          updateBackendHealth(backend.url, isHealthy);
        })
        .catch(err => {
          updateBackendHealth(backend.url, false);
        });
    });
  }, config.interval);
  
  /**
   * Check if a backend is healthy
   * @param {string} url - The backend URL
   * @param {Object} checkConfig - Health check configuration
   * @returns {Promise<boolean>} - Promise resolving to health status
   */
  function checkBackendHealth(url, checkConfig) {
    return new Promise((resolve, reject) => {
      try {
        const urlObj = new URL(url);
        const client = urlObj.protocol === 'https:' ? https : http;
        
        const req = client.request({
          hostname: urlObj.hostname,
          port: urlObj.port,
          path: checkConfig.path,
          method: 'GET',
          timeout: checkConfig.timeout
        }, res => {
          let data = '';
          
          res.on('data', chunk => {
            data += chunk;
          });
          
          res.on('end', () => {
            const isHealthy = res.statusCode >= 200 && res.statusCode < 300;
            resolve(isHealthy);
          });
        });
        
        req.on('error', err => {
          reject(err);
        });
        
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Health check timed out'));
        });
        
        req.end();
      } catch (err) {
        reject(err);
      }
    });
  }
  
  /**
   * Update the health status of a backend
   * @param {string} url - The backend URL
   * @param {boolean} isHealthy - Whether the backend is healthy
   */
  function updateBackendHealth(url, isHealthy) {
    const counter = healthCounters[url];
    if (!counter) return;
    
    if (isHealthy) {
      counter.healthy++;
      counter.unhealthy = 0;
    } else {
      counter.unhealthy++;
      counter.healthy = 0;
    }
    
    // Check for state change based on thresholds
    let newStatus = counter.lastStatus;
    
    if (counter.lastStatus && counter.unhealthy >= config.unhealthyThreshold) {
      newStatus = false;
    } else if (!counter.lastStatus && counter.healthy >= config.healthyThreshold) {
      newStatus = true;
    }
    
    // Emit event if status changed
    if (newStatus !== counter.lastStatus) {
      counter.lastStatus = newStatus;
      emitter.emit('health', url, newStatus);
    }
  }
  
  // Clean up on app exit
  process.on('exit', () => {
    clearInterval(intervalId);
  });
  
  return emitter;
}

module.exports = { startHealthChecker };