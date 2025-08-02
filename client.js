// client.js
import OpenAI from "openai"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import dotenv from "dotenv"
import readline from "readline/promises"



dotenv.config()

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
console.log(`client: OPENAI_API_KEY = ${OPENAI_API_KEY}`);
if (!OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is not set")
}


class MCPClient {
  constructor() {
    this.llm = new OpenAI({ apiKey: OPENAI_API_KEY })
    console.log(`@@@ MCPClient ctor: this.llm = ${this.llm}`);
    this.mcp = new Client({ name: "mcp-client-cli", version: "1.0.0" })
    this.transport = null
    this.tools = []
  }

  async connectToServer(serverScriptPath) {
    if (!serverScriptPath.endsWith(".js")) {
      throw new Error("Server script must be a .js file")
    }

    this.transport = new StdioClientTransport({
      command: process.execPath,
      args: [serverScriptPath],
    })
    await this.mcp.connect(this.transport)

    const toolsResult = await this.mcp.listTools()
    this.tools = toolsResult.tools.map(tool => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema,
      }
    }))

    console.log("Connected to server with tools:", this.tools.map(tool => tool.function.name))
  }

  async processQuery(query) {
    console.log(`\nclient.processQuery: query = ${query}`);
    const messages = [{ role: "user", content: query }]
    console.log(`\nmessages[0] = ${messages[0]}:`);
    console.dir(messages[0]);
    console.log(`\nthis.tools:`);
    console.dir(this.tools);
    try{
//      let response = await this.llm.chat.completions.create({
//        model: "gpt-3.5-turbo",
//        messages: [{ role: "user", content: "Hello!" }],
//        max_tokens: 50
//      });
//      console.log(`\ntest response:`);
//      console.log(response.choices[0].message.content);

      const response = await this.llm.chat.completions.create({
        //model: "gpt-4.1-turbo",
        model: "davinci-002",
        max_tokens: 1000,
        messages,
        tools: this.tools,
        tool_choice: "auto"
      });
      console.log(`\n*************************`);
      console.log(`\nllm response:`);
      console.dir(response);
    }catch(error){
      console.error("OpenAI Error:", error);
    }

    const finalText = []
    const responseMessage = response.choices[0].message
    console.log(`llm responseMessage = ${responseMessage}:`);
    console.dir(responseMessage);
    if (responseMessage.content) finalText.push(responseMessage.content)

    const { tool_calls } = responseMessage
    if (tool_calls && tool_calls.length > 0) {
      for (const toolCall of tool_calls) {
        const toolName = toolCall.function.name
        const toolArgs = JSON.parse(toolCall.function.arguments)
        const result = await this.mcp.callTool({ name: toolName, arguments: toolArgs })
        finalText.push(`[Calling tool ${toolName} with args ${JSON.stringify(toolArgs)}]`)

        messages.push(responseMessage)
        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          name: toolName,
          content: JSON.stringify(result.content)
        })

        const followUpResponse = await this.llm.chat.completions.create({
          //model: "gpt-4.1-turbo",
          model: "davinci-002",
          max_tokens: 1000,
          messages,
        })
        finalText.push(followUpResponse.choices[0].message.content || "")
      }
    }

    return finalText.join("\n")
  }

  async chatLoop() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

    try {
      console.log("\nMCP Client Started!")
      console.log("Type your queries or 'quit' to exit.")
      console.log("queries should have format 'What is the weather in <city>?'")

      while (true) {
        const message = await rl.question("\nQuery: ")
        console.log(`message to be sent = ${message}`);
        if (message.toLowerCase() === "quit") break
        const response = await this.processQuery(message)
        console.log(`client: response from server = ${response}`);
      }
    } finally {
      rl.close()
    }
  }

  async cleanup() {
    await this.mcp.close()
  }
}

async function main() {
  if (process.argv.length < 3) {
    console.log("Usage: node client.js <path_to_server_script>")
    return
  }
  const mcpClient = new MCPClient()
  try {
    console.log(`server.main: serverScriptPath = ${process.argv[2]}`);
    await mcpClient.connectToServer(process.argv[2])
    await mcpClient.chatLoop()
  } finally {
    await mcpClient.cleanup()
    process.exit(0)
  }
}

main()
