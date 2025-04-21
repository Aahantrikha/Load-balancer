const { spawn } = require('child_process');
const path = require('path');

// Start multiple test servers
function startTestServers() {
  const server1 = spawn('node', ['test/test-server.js', '3000', 'backend-1'], {
    stdio: 'inherit'
  });

  const server2 = spawn('node', ['test/test-server.js', '3001', 'backend-2'], {
    stdio: 'inherit'
  });

  // Handle process termination
  process.on('SIGINT', () => {
    server1.kill();
    server2.kill();
    process.exit();
  });
}

startTestServers();