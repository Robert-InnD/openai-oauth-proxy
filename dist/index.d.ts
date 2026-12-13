import { Server } from 'node:http';
import { FetchFunction } from '@ai-sdk/provider-utils';

type AuthLoaderOptions = {
    clientId?: string;
    issuer?: string;
    tokenUrl?: string;
    authFilePath?: string;
    fetch: FetchFunction;
    ensureFresh?: boolean;
    now?: () => Date;
};

type JsonRecord = Record<string, unknown>;
type CodexResponsesStateSnapshot = {
    items: Array<{
        id: string;
        item: JsonRecord;
    }>;
    responses: Array<{
        id: string;
        input: unknown[];
        output: JsonRecord[];
    }>;
};
type CodexResponsesStateOptions = {
    snapshot?: CodexResponsesStateSnapshot;
    onChange?: (snapshot: CodexResponsesStateSnapshot) => void;
};
declare class CodexResponsesState {
    private readonly items;
    private readonly responses;
    private readonly pendingCaptures;
    private readonly onChange?;
    constructor(options?: CodexResponsesStateOptions);
    waitForPendingCaptures(): Promise<void>;
    trackPendingCapture(promise: Promise<void>): void;
    requiresCachedState(body: JsonRecord): boolean;
    expandRequestBody(body: JsonRecord): JsonRecord;
    rememberResponse(response: unknown, requestBody?: JsonRecord): void;
    snapshot(): CodexResponsesStateSnapshot;
    private expandInput;
    private emitChange;
}

type CodexOAuthSettings = Omit<AuthLoaderOptions, "fetch"> & {
    baseURL?: string;
    codexVersion?: string;
    fetch?: FetchFunction;
    headers?: Record<string, string>;
    instructions?: string;
    store?: boolean;
    responsesState?: CodexResponsesState | false;
};

type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;
type JsonObject = {
    [key: string]: JsonValue;
};
type ChatToolDefinition = {
    type?: string;
    function?: {
        name?: string;
        description?: string;
        parameters?: JsonObject;
    };
};
type ChatToolChoice = "auto" | "none" | "required" | {
    type?: string;
    function?: {
        name?: string;
    };
};
type ChatMessage = {
    role?: string;
    content?: unknown;
    tool_calls?: Array<{
        id?: string;
        type?: string;
        function?: {
            name?: string;
            arguments?: string;
        };
    }>;
    tool_call_id?: string;
};
type ChatRequest = {
    model?: string;
    messages?: ChatMessage[];
    stream?: boolean;
    tools?: ChatToolDefinition[];
    tool_choice?: ChatToolChoice;
    temperature?: number;
    top_p?: number;
    stop?: string | string[];
    max_tokens?: number;
    parallel_tool_calls?: boolean;
    reasoning_effort?: "none" | "minimal" | "low" | "medium" | "high";
};
type ChatRequestSummary = {
    bodyKeys: string[];
    messageCount: number;
    messageRoles: string[];
    model?: string;
    reasoningEffort?: ChatRequest["reasoning_effort"];
    stream: boolean;
    toolCount: number;
};
type UsageLike = {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    reasoningTokens?: number;
    cachedInputTokens?: number;
};
type OpenAIOAuthServerLogEvent = ({
    type: "chat_request";
    requestId: string;
    path: "/v1/chat/completions";
} & ChatRequestSummary) | {
    type: "chat_response";
    durationMs: number;
    finishReason?: string;
    path: "/v1/chat/completions";
    requestId: string;
    status: number;
    stream: boolean;
    usage: UsageLike;
} | {
    type: "chat_error";
    durationMs: number;
    message: string;
    path: "/v1/chat/completions";
    requestId: string;
};
declare const defaultOpenAIOAuthModels: readonly string[];
type OpenAIOAuthServerOptions = Omit<CodexOAuthSettings, "responsesState"> & {
    host?: string;
    port?: number;
    models?: string[];
    codexVersion?: string;
    requestLogger?: (event: OpenAIOAuthServerLogEvent) => void;
};
type RunningOpenAIOAuthServer = {
    server: Server;
    host: string;
    port: number;
    url: string;
    close: () => Promise<void>;
};

declare const createOpenAIOAuthFetchHandler: (settings?: OpenAIOAuthServerOptions) => ((request: Request) => Promise<Response>);
declare const startOpenAIOAuthServer: (settings?: OpenAIOAuthServerOptions) => Promise<RunningOpenAIOAuthServer>;

export { type OpenAIOAuthServerLogEvent, type OpenAIOAuthServerOptions, type RunningOpenAIOAuthServer, createOpenAIOAuthFetchHandler, defaultOpenAIOAuthModels, startOpenAIOAuthServer };
