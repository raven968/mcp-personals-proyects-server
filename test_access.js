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
        // console.log('Received response:', JSON.stringify(response, null, 2));

        if (response.result && response.id === 1) {
            console.log('--- READ FILE RESULT ---');
            const contentBlock = response.result.content[0];
            if (contentBlock.type === 'text') {
                 console.log(contentBlock.text);
            } else {
                console.log('Result is not text:', contentBlock);
            }
             process.exit(0);
        } else if (response.error) {
            console.error('Error from server:', response.error);
            process.exit(1);
        }
      } catch (e) {
        // console.error('Failed to parse JSON:', line);
      }
    }
  }
});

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

// We will try to read 'package.json' from the 'mcp_server' project
const readFileRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: {
    name: "read_project_file",
    arguments: {
        project: "mcp_server",
        filePath: "package.json"
    }
  }
};

server.stdin.write(JSON.stringify(initRequest) + '\n');

setTimeout(() => {
    // console.log('Sending read_project_file request...');
    server.stdin.write(JSON.stringify(readFileRequest) + '\n');
}, 1000)

setTimeout(() => {
  console.log('Timeout, killing server');
  server.kill();
}, 5000);
