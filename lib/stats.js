/**
 * Statistics collector for the load balancer
 */
class StatsCollector {
  constructor() {
    this.totalRequests = 0;
    this.totalErrors = 0;
    this.totalResponseTime = 0;
    this.startTime = Date.now();
    
    // For calculating moving averages
    this.recentRequests = [];
    this.recentResponseTimes = [];
    this.recentErrors = [];
    
    // Maximum size for recent stats arrays
    this.maxRecentSize = 100;
  }
  
  /**
   * Record a new request
   */
  recordRequest() {
    this.totalRequests++;
    this.recentRequests.push(Date.now());
    
    // Trim recent requests array if it gets too large
    if (this.recentRequests.length > this.maxRecentSize) {
      this.recentRequests.shift();
    }
  }
  
  /**
   * Record a response and its processing time
   * @param {number} responseTime - Response time in milliseconds
   */
  recordResponse(responseTime) {
    this.totalResponseTime += responseTime;
    this.recentResponseTimes.push(responseTime);
    
    // Trim recent response times array if it gets too large
    if (this.recentResponseTimes.length > this.maxRecentSize) {
      this.recentResponseTimes.shift();
    }
  }
  
  /**
   * Record an error
   */
  recordError() {
    this.totalErrors++;
    this.recentErrors.push(Date.now());
    
    // Trim recent errors array if it gets too large
    if (this.recentErrors.length > this.maxRecentSize) {
      this.recentErrors.shift();
    }
  }
  
  /**
   * Get the average response time
   */
  get avgResponseTime() {
    if (this.totalRequests === 0) return 0;
    return this.totalResponseTime / this.totalRequests;
  }
  
  /**
   * Get the recent average response time
   */
  get recentAvgResponseTime() {
    if (this.recentResponseTimes.length === 0) return 0;
    const sum = this.recentResponseTimes.reduce((a, b) => a + b, 0);
    return sum / this.recentResponseTimes.length;
  }
  
  /**
   * Get the error rate
   */
  get errorRate() {
    if (this.totalRequests === 0) return 0;
    return this.totalErrors / this.totalRequests;
  }
  
  /**
   * Get the recent error rate
   */
  get recentErrorRate() {
    if (this.recentRequests.length === 0) return 0;
    
    // Only consider errors within the recent window
    const recentWindow = this.recentRequests[0];
    const recentErrorCount = this.recentErrors.filter(time => time >= recentWindow).length;
    
    return recentErrorCount / this.recentRequests.length;
  }
  
  /**
   * Get the request rate (requests per second)
   */
  get requestRate() {
    const uptime = (Date.now() - this.startTime) / 1000;
    if (uptime === 0) return 0;
    return this.totalRequests / uptime;
  }
  
  /**
   * Get the recent request rate
   */
  get recentRequestRate() {
    if (this.recentRequests.length < 2) return 0;
    
    const timeWindow = (this.recentRequests[this.recentRequests.length - 1] - 
                        this.recentRequests[0]) / 1000;
    
    if (timeWindow === 0) return 0;
    return this.recentRequests.length / timeWindow;
  }
  
  /**
   * Reset statistics
   */
  reset() {
    this.totalRequests = 0;
    this.totalErrors = 0;
    this.totalResponseTime = 0;
    this.startTime = Date.now();
    this.recentRequests = [];
    this.recentResponseTimes = [];
    this.recentErrors = [];
  }
}

module.exports = { StatsCollector };