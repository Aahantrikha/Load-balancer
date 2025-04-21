/**
 * Create a load balancer with the specified algorithm
 * @param {string} algorithm - The load balancing algorithm to use
 * @returns {Object} - The balancer object
 */
function createBalancer(algorithm = 'round-robin') {
  // Available backends
  const backends = [];
  
  // Current position for round-robin
  let currentIndex = 0;
  
  const balancer = {
    /**
     * Add a backend to the load balancer
     * @param {Object} backend - The backend to add
     */
    addBackend(backend) {
      backends.push(backend);
    },
    
    /**
     * Remove a backend from the load balancer
     * @param {string} url - The URL of the backend to remove
     */
    removeBackend(url) {
      const index = backends.findIndex(b => b.url === url);
      if (index !== -1) {
        backends.splice(index, 1);
        if (currentIndex >= backends.length) {
          currentIndex = 0;
        }
      }
    },
    
    /**
     * Get a backend based on the selected algorithm
     * @param {Array} availableBackends - List of available backends
     * @returns {Object|null} - The selected backend or null if none available
     */
    getBackend(availableBackends) {
      const backendList = availableBackends || backends;
      
      if (backendList.length === 0) {
        return null;
      }
      
      // Select backend based on the algorithm
      switch (algorithm) {
        case 'round-robin':
          return roundRobin(backendList);
        
        case 'least-connections':
          return leastConnections(backendList);
          
        case 'ip-hash':
          return ipHash(backendList, null); // Not implemented yet
          
        case 'weighted':
          return weightedRoundRobin(backendList);
          
        default:
          return roundRobin(backendList);
      }
    }
  };
  
  /**
   * Round-robin algorithm
   * @param {Array} backendList - List of backends
   * @returns {Object} - The selected backend
   */
  function roundRobin(backendList) {
    const backend = backendList[currentIndex];
    currentIndex = (currentIndex + 1) % backendList.length;
    return backend;
  }
  
  /**
   * Least connections algorithm (simplified)
   * @param {Array} backendList - List of backends
   * @returns {Object} - The selected backend
   */
  function leastConnections(backendList) {
    return backendList.reduce((min, backend) => 
      (!min || backend.stats.requests < min.stats.requests) ? backend : min, null);
  }
  
  /**
   * Weighted round-robin algorithm
   * @param {Array} backendList - List of backends
   * @returns {Object} - The selected backend
   */
  function weightedRoundRobin(backendList) {
    // Create array with backends repeated according to their weight
    const weightedList = [];
    
    backendList.forEach(backend => {
      for (let i = 0; i < backend.weight; i++) {
        weightedList.push(backend);
      }
    });
    
    // Use round-robin on the weighted list
    const index = currentIndex % weightedList.length;
    currentIndex = (currentIndex + 1) % weightedList.length;
    
    return weightedList[index];
  }
  
  return balancer;
}

module.exports = { createBalancer };