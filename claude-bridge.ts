import { spawn } from "node:child_process";

export interface ClaudeResponse {
  text: string;
  sessionId: string;
}

export interface ClaudeOptions {
  prompt: string;
  cwd?: string;
  resumeSessionId?: string;
  allowedTools?: string[];
  maxTurns?: number;
}

/**
 * Run a Claude Code query via the CLI in print mode.
 * Returns the text response and session ID for multi-turn.
 */
export async function runClaude(options: ClaudeOptions): Promise<ClaudeResponse> {
  const { prompt, cwd, resumeSessionId, allowedTools, maxTurns } = options;

  const args: string[] = [
    "-p", prompt,
    "--output-format", "json",
  ];

  if (resumeSessionId) {
    args.push("--resume", resumeSessionId);
  }

  if (allowedTools && allowedTools.length > 0) {
    for (const tool of allowedTools) {
      args.push("--allowedTools", tool);
    }
  }

  if (maxTurns) {
    args.push("--max-turns", String(maxTurns));
  }

  return new Promise((resolve, reject) => {
    const proc = spawn("claude", args, {
      cwd: cwd || process.env.CLAUDE_WORKING_DIR || process.env.HOME,
      env: { ...process.env },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    proc.on("error", (err) => {
      reject(new Error(`Failed to spawn claude: ${err.message}`));
    });

    proc.on("close", (code) => {
      if (code !== 0 && !stdout.trim()) {
        reject(new Error(`claude exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const parsed = parseClaudeOutput(stdout);
        resolve(parsed);
      } catch {
        resolve({
          text: stdout.trim() || stderr.trim() || "(no response)",
          sessionId: "",
        });
      }
    });

    proc.stdin.end();
  });
}

function parseClaudeOutput(raw: string): ClaudeResponse {
  const trimmed = raw.trim();
  const lines = trimmed.split("\n").filter((l) => l.trim());
  let parsed: any;

  try {
    parsed = JSON.parse(trimmed);
  } catch {
    const lastLine = lines[lines.length - 1];
    parsed = JSON.parse(lastLine);
  }

  let text = "";
  if (typeof parsed.result === "string") {
    text = parsed.result;
  } else if (Array.isArray(parsed.result)) {
    text = parsed.result
      .filter((block: any) => block.type === "text")
      .map((block: any) => block.text)
      .join("\n");
  } else if (parsed.text) {
    text = parsed.text;
  } else if (parsed.message) {
    text = parsed.message;
  }

  const sessionId = parsed.session_id || parsed.sessionId || "";

  return { text: text || "(empty response)", sessionId };
}

/**
 * Truncate long responses to fit within Webex's message limits (~7,400 chars).
 */
export function truncateForWebex(text: string, maxLen = 7000): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen) + "\n\n…_(response truncated)_";
}
