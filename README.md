# Projects MCP Server

An MCP server to access projects located in `/your/path/to/projects/`.

## Installation

1.  Navigate to the directory:
    ```bash
    cd /your/path/to/projects/mcp_server
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  **Configure environment:**
    - Copy `.env.example` to `.env`:
      ```bash
      cp .env.example .env
      ```
    - Edit `.env` and ensure `PROJECTS_BASE_DIR` points to your projects folder.
4.  Build the server:
    ```bash
    npm run build
    ```

## Usage

You can run the server directly:
```bash
node dist/index.js
```

### Configuration in MCP Clients

Add the following to your MCP client configuration:

```json
{
  "projects": {
    "command": "node",
    "args": [
      "/your/path/to/mcp_server/dist/index.js"
    ]
  }
}
```

## Tools & Resources

### Resources
- `projects://list`: JSON list of all projects.
- `projects://{project}/read/{path}`: Read content of a file.

### Tools
- `list_projects`: List all available projects.
- `list_project_files(project, subpath?)`: List files in a project/directory.
- `read_project_file(project, filePath)`: Read a specific file.
