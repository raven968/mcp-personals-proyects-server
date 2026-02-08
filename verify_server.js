const { spawn } = require('child_process');
const path = require('path');

const serverPath = path.join(__dirname, 'dist/index.js');
const server = spawn('node', [serverPath], {
  stdio: ['pipe', 'pipe', 'inherit']
});

let buffer = '';

server.stdout.on('data', (data) => {
  const chunk = data.toString();
  buffer += chunk;
  
  const lines = buffer.split('\n');
  buffer = lines.pop(); // Keep the incomplete line in the buffer

  for (const line of lines) {
    if (line.trim()) {
      try {
        const response = JSON.parse(line);
        console.log('Received response:', JSON.stringify(response, null, 2));

        if (response.result && response.id === 1) {
            console.log('List Projects Result:', response.result);
            // After listing, try to read a file from the first project (if any)
            // Just exit for now
             process.exit(0);
        }
      } catch (e) {
        console.error('Failed to parse JSON:', line);
      }
    }
  }
});

const listProjectsRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: {
    name: "list_projects",
    arguments: {}
  }
};

const initRequest = {
    jsonrpc: "2.0",
    id: 0,
    method: "initialize",
    params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: {
            name: "test-client",
            version: "1.0.0"
        }
    }
}

console.log('Sending initialize request...');
server.stdin.write(JSON.stringify(initRequest) + '\n');


setTimeout(() => {
    console.log('Sending list_projects request...');
    server.stdin.write(JSON.stringify(listProjectsRequest) + '\n');
}, 1000)


setTimeout(() => {
  console.log('Timeout, killing server');
  server.kill();
}, 5000);
