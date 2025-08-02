//server.js
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { 
    StdioServerTransport 
} from '@modelcontextprotocol/sdk/server/stdio.js'
import { 
    CallToolRequestSchema, ListToolsRequestSchema 
} from '@modelcontextprotocol/sdk/types.js'
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'


const server = new Server(
  {
    name: 'favorite-server',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
)

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [{
      name: "get_weather",
      description: "Returns the weather for a given City",
      inputSchema: {
        type: "object",
        properties: {
          city: {
            type: 'string',
            description: 'the city to check the weather in',
          }
        },
        required: ["city"]
      }
    }],
  }
})

server.setRequestHandler(CallToolRequestSchema, async request => {
  console.log(`\nserver: received request object:`);
  console.dir(request);
  if (request.params.name === "get_weather") {
    const { city } = request.params.arguments
    console.log(`\nserver: received request.params.arguments:`);
    console.dir(request.params.arguments);
    console.log(`\nserver: city = ${city}`);
    return {
      content: [{
        type: 'text',
        text: `The weather in ${city} is sunny, 45°.`,
      }],
    }
  }
  throw new McpError(ErrorCode.ToolNotFound, "Tool not found")
})

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch(error => {
  console.error('Server error:', error)
  process.exit(1)
})
