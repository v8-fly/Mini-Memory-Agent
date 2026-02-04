import "dotenv/config";
import { Command } from "commander";
import { getConfig } from "./memory/config.js";
import { indexMemory } from "./memory/index.js";
import { searchMemory } from "./memory/search.js";
import { startServer } from "./memory/server.js";

const program = new Command();

program
  .name("mini-memory")
  .description("Local-first agentic memory system")
  .version("0.1.0");

program
  .command("index")
  .description("Index memory sources")
  .action(async () => {
    const config = getConfig();
    await indexMemory(config);
    console.log("Memory indexed.");
  });

program
  .command("search")
  .description("Search memory")
  .argument("<query>", "Search query")
  .action(async (query: string) => {
    const config = getConfig();
    const results = await searchMemory(config, query);
    console.log(JSON.stringify({ results }, null, 2));
  });

program
  .command("serve")
  .description("Start the memory web UI")
  .option("-p, --port <port>", "Port", "3000")
  .action(async (options: { port: string }) => {
    const port = Number(options.port);
    await startServer(port);
    console.log(`Server running on http://localhost:${port}`);
  });

program.parseAsync();
