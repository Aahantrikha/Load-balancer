const http = require('http');

// Create a simple HTTP server for testing the load balancer
const port = process.argv[2] || 3000;
const serverName = process.argv[3] || `server-${port}`;

const server = http.createServer((req, res) => {
  // Add artificial delay to simulate processing time
  const delay = Math.floor(Math.random() * 50) + 10;
  
  setTimeout(() => {
    // Log the request
    console.log(`[${serverName}] ${req.method} ${req.url}`);
    
    // Handle health check endpoint
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'healthy', server: serverName }));
      return;
    }
    
    // Respond with server info
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Test Server</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              margin-top: 50px;
            }
            .server-info {
              padding: 20px;
              background-color: #f0f0f0;
              border-radius: 5px;
              display: inline-block;
            }
            .server-name {
              font-weight: bold;
              color: #333;
            }
          </style>
        </head>
        <body>
          <div class="server-info">
            <h1>Test Server</h1>
            <p>This request was handled by: <span class="server-name">${serverName}</span></p>
            <p>Server port: ${port}</p>
            <p>Request path: ${req.url}</p>
            <p>Request method: ${req.method}</p>
            <p>Request ID: ${req.headers['x-request-id'] || 'none'}</p>
            <p>Response time: ${delay}ms</p>
            <p>Time: ${new Date().toISOString()}</p>
          </div>
        </body>
      </html>
    `);
  }, delay);
});

server.listen(port, () => {
  console.log(`Test server "${serverName}" running on port ${port}`);
});