#!/usr/bin/env node
import {
  DEFAULT_PORT,
  createCodexOAuthClient,
  resolveAuthFileCandidates,
  resolveOpenAIOAuthModels,
  startOpenAIOAuthServer
} from "./chunk-UDNXTOWQ.js";

// src/cli-app.ts
import { access } from "fs/promises";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

// package.json
var package_default = {
  name: "openai-oauth",
  version: "1.0.1",
  description: "Free OpenAI API access with your ChatGPT account.",
  type: "module",
  bin: {
    "openai-oauth": "./dist/cli.js"
  },
  exports: {
    ".": {
      types: "./dist/index.d.ts",
      default: "./dist/index.js"
    }
  },
  files: [
    "dist"
  ],
  scripts: {
    build: "tsup src/index.ts src/cli.ts --format esm --dts --outDir dist --clean",
    dev: "bun ./src/cli.ts",
    prepublishOnly: "bun run build",
    typecheck: "tsc --noEmit",
    test: "vitest run",
    "test:live": "LIVE_CODEX_E2E=1 vitest run test/live.e2e.test.ts"
  },
  dependencies: {
    ai: "6.0.116",
    yargs: "^17.7.2"
  },
  devDependencies: {
    "@ai-sdk/openai": "3.0.41",
    "@types/node": "20.17.24",
    "@types/yargs": "^17.0.33",
    "openai-oauth-core": "file:../openai-oauth-core",
    "openai-oauth-provider": "file:../openai-oauth-provider",
    typescript: "latest",
    vitest: "latest",
    zod: "^3.25.76"
  },
  author: "EvanZhouDev",
  license: "AGPL-3.0-only",
  bugs: {
    url: "https://github.com/EvanZhouDev/openai-oauth/issues"
  },
  homepage: "https://github.com/EvanZhouDev/openai-oauth#readme"
};

// src/cli-logging.ts
var ansi = {
  dim: "\x1B[2m",
  reset: "\x1B[0m",
  underline: "\x1B[4m"
};
var formatWarningMessage = (warning, provider, model) => {
  const prefix = `openai-oauth Warning (${provider} / ${model}):`;
  switch (warning.type) {
    case "unsupported": {
      let message = `${prefix} The feature "${warning.feature}" is not supported.`;
      if (warning.details) {
        message += ` ${warning.details}`;
      }
      return message;
    }
    case "compatibility": {
      let message = `${prefix} The feature "${warning.feature}" is used in a compatibility mode.`;
      if (warning.details) {
        message += ` ${warning.details}`;
      }
      return message;
    }
    case "other":
      return `${prefix} ${warning.message ?? "Unknown warning."}`;
    default:
      return `${prefix} ${JSON.stringify(warning, null, 2)}`;
  }
};
var withAnsi = (text, code, options) => {
  if (!options?.useColor) {
    return text;
  }
  return `${code}${text}${ansi.reset}`;
};
var underline = (text, options) => withAnsi(text, ansi.underline, options);
var dim = (text, options) => withAnsi(text, ansi.dim, options);
var toStartupMessage = (baseUrl, availableModels, options) => [
  `OpenAI-compatible endpoint ready at ${underline(baseUrl, options)}`,
  dim("Use this as your OpenAI base URL. No API key is required.", options),
  "",
  `Available Models: ${availableModels.join(", ")}`
].join("\n");
var installCliWarningLogger = () => {
  let hasLoggedWarningSystemMessage = false;
  globalThis.AI_SDK_LOG_WARNINGS = ({ warnings, provider, model }) => {
    if (warnings.length === 0) {
      return;
    }
    if (!hasLoggedWarningSystemMessage) {
      hasLoggedWarningSystemMessage = true;
      console.info("");
      console.info(
        "openai-oauth Warning System: To turn off warning logging, set the AI_SDK_LOG_WARNINGS global to false."
      );
    }
    for (const warning of warnings) {
      console.warn(formatWarningMessage(warning, provider, model));
    }
  };
};

// src/cli-app.ts
var parseModels = (value) => {
  if (typeof value !== "string") {
    return void 0;
  }
  const models = value.split(",").map((entry) => entry.trim()).filter((entry) => entry.length > 0);
  return models.length > 0 ? models : void 0;
};
var helpLines = [
  "Free OpenAI API access with your ChatGPT account.",
  "",
  "Usage",
  "  npx openai-oauth@latest [options]",
  "",
  "Options",
  "  --host <host>              Host interface to bind to.",
  "  --port <port>              Port to listen on. Default: 10531",
  "  --models <ids>             Comma-separated model ids to expose from /v1/models.",
  "  --codex-version <version>  Codex API version to use for model discovery.",
  "  --base-url <url>           Override the upstream Codex base URL.",
  "  --oauth-client-id <id>     Override the OAuth client id used for refresh.",
  "  --oauth-token-url <url>    Override the OAuth token URL used for refresh.",
  "  --oauth-file <path>        Path to the local auth.json file.",
  "",
  "Flags",
  "  --help                     Show help",
  `  --version                  Show version (${package_default.version})`,
  "",
  "Notes",
  "  If no auth file is found, run: npx @openai/codex login",
  "  By default, available models are discovered from your account."
];
var createCliParser = (argv) => yargs(argv).scriptName("openai-oauth").strict().help(false).version(false).option("host", {
  type: "string",
  describe: "Host interface to bind to."
}).option("port", {
  type: "number",
  describe: "Port to listen on. Default: 10531"
}).option("models", {
  type: "string",
  describe: "Comma-separated model ids to expose from /v1/models.",
  coerce: parseModels
}).option("codex-version", {
  type: "string",
  describe: "Codex API version to use for model discovery."
}).option("base-url", {
  type: "string",
  describe: "Override the upstream Codex base URL."
}).option("oauth-client-id", {
  type: "string",
  describe: "Override the OAuth client id used for refresh."
}).option("oauth-token-url", {
  type: "string",
  describe: "Override the OAuth token URL used for refresh."
}).option("oauth-file", {
  type: "string",
  describe: "Path to the local auth.json file."
});
var isHelpFlag = (argv) => argv.includes("--help") || argv.includes("-h");
var isVersionFlag = (argv) => argv.includes("--version");
var toHelpMessage = () => helpLines.join("\n");
var parseCliArgs = (argv) => {
  const parsed = createCliParser(argv).parseSync();
  return {
    host: parsed.host,
    port: parsed.port,
    models: parsed.models,
    codexVersion: parsed.codexVersion,
    baseURL: parsed.baseUrl,
    clientId: parsed.oauthClientId,
    tokenUrl: parsed.oauthTokenUrl,
    authFilePath: parsed.oauthFile
  };
};
var toServerOptions = (args) => ({
  host: args.host,
  port: args.port ?? DEFAULT_PORT,
  models: args.models,
  codexVersion: args.codexVersion,
  baseURL: args.baseURL,
  clientId: args.clientId,
  tokenUrl: args.tokenUrl,
  authFilePath: args.authFilePath
});
var findExistingAuthFile = async (authFilePath) => {
  for (const candidate of resolveAuthFileCandidates(authFilePath)) {
    try {
      await access(candidate);
      return candidate;
    } catch {
    }
  }
  return void 0;
};
var toMissingAuthFileMessage = (authFilePath) => {
  if (authFilePath) {
    return [
      `No auth file was found at ${authFilePath}.`,
      "Run `npx @openai/codex login` and try again."
    ].join("\n");
  }
  const candidates = resolveAuthFileCandidates(void 0);
  return [
    `No auth file was found in the default search paths: ${candidates.join(", ")}.`,
    "Run `npx @openai/codex login` and try again."
  ].join("\n");
};
var runCli = async (argv = hideBin(process.argv)) => {
  if (isHelpFlag(argv)) {
    console.log(toHelpMessage());
    return;
  }
  if (isVersionFlag(argv)) {
    console.log(package_default.version);
    return;
  }
  installCliWarningLogger();
  const args = parseCliArgs(argv);
  const options = toServerOptions(args);
  const existingAuthFile = await findExistingAuthFile(options.authFilePath);
  if (!existingAuthFile) {
    throw new Error(toMissingAuthFileMessage(options.authFilePath));
  }
  const client = createCodexOAuthClient({
    ...options,
    responsesState: false
  });
  const availableModels = await resolveOpenAIOAuthModels(
    client,
    options.models,
    {
      codexVersion: options.codexVersion,
      onWarning: (message) => {
        console.error(message);
      }
    }
  );
  const server = await startOpenAIOAuthServer(options);
  const preflightModel = availableModels.includes("gpt-5.5") ? "gpt-5.5" : availableModels[0] ?? "gpt-4o";
  fetch(`http://127.0.0.1:${server.port}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: preflightModel,
      messages: [{ role: "user", content: "hello" }],
      max_tokens: 1,
      stream: false
    })
  }).catch(() => {
  });
  console.log(
    toStartupMessage(
      `http://${server.host}:${server.port}/v1`,
      availableModels,
      {
        useColor: process.stdout.isTTY
      }
    )
  );
  const shutdown = async () => {
    await server.close();
    process.exit(0);
  };
  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
};

// src/cli.ts
void runCli().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Failed to start openai-oauth."
  );
  process.exit(1);
});
