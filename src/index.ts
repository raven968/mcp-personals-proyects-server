import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";
import * as dotenv from "dotenv";

dotenv.config();

// Define the projects directory
const PROJECTS_BASE_DIR = process.env.PROJECTS_BASE_DIR;

if (!PROJECTS_BASE_DIR) {
  console.error("Error: PROJECTS_BASE_DIR environment variable is not set.");
  process.exit(1);
}

const server = new McpServer({
  name: "projects-mcp-server",
  version: "1.0.0",
});

// Helper to validate and get absolute path, preventing directory traversal
async function getSafePath(projectDir: string, subPath: string = ""): Promise<string | null> {
  const normalizedBase = path.normalize(PROJECTS_BASE_DIR);
  const targetPath = path.normalize(path.join(PROJECTS_BASE_DIR, projectDir, subPath));

  // Ensure the target path starts with the base path
  if (!targetPath.startsWith(normalizedBase)) {
    return null;
  }

  try {
    const stats = await fs.stat(targetPath);
    return targetPath;
  } catch (error) {
    return null;
  }
}

// Resource: List all projects
server.resource(
  "projects",
  "projects://list",
  async (uri) => {
    try {
      const entries = await fs.readdir(PROJECTS_BASE_DIR, { withFileTypes: true });
      const projects = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);

      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(projects, null, 2),
          },
        ],
      };
    } catch (error) {
      if (error instanceof Error) {
           throw new Error(`Failed to list projects: ${error.message}`);
      }
      throw new Error(`Failed to list projects: Unknown error`);
    }
  }
);

// Resource: Read file content
server.resource(
  "project-file",
  "projects://{project}/read/{filePath}",
  async (uri, { project, filePath }) => {
    const safePath = await getSafePath(project, filePath);
    
    if (!safePath) {
      throw new Error(`File not found or access denied: ${project}/${filePath}`);
    }

    try {
        const stats = await fs.stat(safePath);
        if(stats.isDirectory()){
            throw new Error(`Path is a directory, not a file: ${project}/${filePath}`);
        }

      const content = await fs.readFile(safePath, "utf-8");
      return {
        contents: [
          {
            uri: uri.href,
            text: content,
          },
        ],
      };
    } catch (error) {
       if (error instanceof Error) {
           throw new Error(`Failed to read file ${filePath} in project ${project}: ${error.message}`);
      }
      throw new Error(`Failed to read file ${filePath} in project ${project}: Unknown error`);
    }
  }
);

// Tool: List Projects (Alternative to resource)
server.tool(
    "list_projects",
    "List all available projects in the projects directory",
    {},
    async () => {
        try {
            const entries = await fs.readdir(PROJECTS_BASE_DIR, { withFileTypes: true });
            const projects = entries
                .filter((entry) => entry.isDirectory())
                .map((entry) => entry.name);
      
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(projects, null, 2),
                },
              ],
            };
          } catch (error) {
              const errorMessage = error instanceof Error ? error.message : "Unknown error";
              return {
                  content: [{ type: "text", text: `Error listing projects: ${errorMessage}` }],
                  isError: true,
              }
          }
    }
);

// Tool: List Files in Project
server.tool(
    "list_project_files",
    "List files and directories in a specific project",
    {
        project: z.string().describe("The name of the project"),
        subpath: z.string().optional().describe("Subdirectory within the project to list (optional)")
    },
    async ({ project, subpath }) => {
        const relativePath = subpath || "";
        const safePath = await getSafePath(project, relativePath);

        if (!safePath) {
             return {
                content: [{ type: "text", text: `Project or path not found: ${project}/${relativePath}` }],
                isError: true,
            };
        }

        try {
            const stats = await fs.stat(safePath);
            if (!stats.isDirectory()) {
                 return {
                    content: [{ type: "text", text: `Path is not a directory: ${project}/${relativePath}` }],
                    isError: true,
                };
            }

            const entries = await fs.readdir(safePath, { withFileTypes: true });
            const files = entries.map((entry) => ({
                name: entry.name,
                type: entry.isDirectory() ? "directory" : "file",
            }));

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(files, null, 2),
                    },
                ],
            };

        } catch (error) {
             const errorMessage = error instanceof Error ? error.message : "Unknown error";
             return {
                 content: [{ type: "text", text: `Error listing files: ${errorMessage}` }],
                 isError: true,
             }
        }
    }
);

// Tool: Read File
server.tool(
    "read_project_file",
    "Read the content of a file within a project",
    {
        project: z.string().describe("The name of the project"),
        filePath: z.string().describe("The path to the file relative to the project root")
    },
    async ({ project, filePath }) => {
        const safePath = await getSafePath(project, filePath);

        if (!safePath) {
             return {
                content: [{ type: "text", text: `File not found or access denied: ${project}/${filePath}` }],
                isError: true,
            };
        }

         try {
            const stats = await fs.stat(safePath);
            if(stats.isDirectory()){
                return {
                    content: [{ type: "text", text: `Path is a directory: ${project}/${filePath}` }],
                    isError: true,
                };
            }
            const content = await fs.readFile(safePath, "utf-8");
             return {
                content: [
                    {
                        type: "text",
                        text: content,
                    },
                ],
            };
         } catch (error) {
              const errorMessage = error instanceof Error ? error.message : "Unknown error";
               return {
                 content: [{ type: "text", text: `Error reading file: ${errorMessage}` }],
                 isError: true,
             }
         }
    }
);

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Projects MCP Server running on stdio");
}

runServer().catch((error) => {
  console.error("Fatal error running server:", error);
  process.exit(1);
});
