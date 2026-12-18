const { spawn } = require('node:child_process');
const { startLoadBalancer } = require('./lib/server');
const { loadConfig } = require('./lib/config');

const children = [
  spawn(process.execPath, ['test/test-server.js', '3000', 'backend-1'], { stdio: 'inherit' }),
  spawn(process.execPath, ['test/test-server.js', '3001', 'backend-2'], { stdio: 'inherit' }),
];

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) child.kill('SIGTERM');
}

for (const child of children) {
  child.on('error', (error) => {
    console.error('Failed to start demo backend:', error.message);
    shutdown();
    process.exitCode = 1;
  });
  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`Demo backend exited unexpectedly (${code ?? 'signal'})`);
      shutdown();
      process.exitCode = 1;
    }
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

async function main() {
  try {
    const config = await loadConfig('./config/default.json');
    config.port = Number(process.env.PORT) || config.port;
    startLoadBalancer(config);
  } catch (error) {
    console.error('Failed to start load balancer demo:', error.message);
    shutdown();
    process.exitCode = 1;
  }
}

main();
