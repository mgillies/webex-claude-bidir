import "dotenv/config";
import Framework from "webex-node-bot-framework";
import { runClaude, truncateForWebex } from "./claude-bridge";
import { sessionStore } from "./session-store";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const WEBEX_ACCESS_TOKEN = process.env.WEBEX_ACCESS_TOKEN;
const CLAUDE_WORKING_DIR = process.env.CLAUDE_WORKING_DIR || process.env.HOME;
const CLAUDE_MAX_TURNS = parseInt(process.env.CLAUDE_MAX_TURNS || "10", 10);

if (!WEBEX_ACCESS_TOKEN) {
  console.error("Missing required env var: WEBEX_ACCESS_TOKEN");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Webex Bot (WebSocket mode — no public URL needed)
// ---------------------------------------------------------------------------

const framework = new Framework({ token: WEBEX_ACCESS_TOKEN });

// ---------------------------------------------------------------------------
// Handle all messages — @mentions in spaces and direct messages
// ---------------------------------------------------------------------------

framework.hears(/.*/, async (bot, trigger) => {
  const userText = trigger.text?.trim();
  if (!userText) return;

  // Use parentId if this is a reply in a thread, otherwise use the message ID
  // as the start of a new session
  const threadId = trigger.message.parentId ?? trigger.message.id;

  const existingSessionId = sessionStore.get(threadId);

  // Post a "thinking" indicator
  await bot.reply(trigger.message, "⏳ Working on it…");

  try {
    const result = await runClaude({
      prompt: userText,
      cwd: CLAUDE_WORKING_DIR,
      resumeSessionId: existingSessionId,
      maxTurns: CLAUDE_MAX_TURNS,
    });

    // Store session ID so follow-ups in the same thread continue the conversation
    if (result.sessionId) {
      sessionStore.set(threadId, result.sessionId, trigger.message.roomId);
    }

    await bot.reply(trigger.message, truncateForWebex(result.text));
  } catch (err: any) {
    await bot.reply(
      trigger.message,
      `⚠️ Claude Code error: ${err.message?.slice(0, 500) || "Unknown error"}`
    );
  }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

framework.on("initialized", () => {
  console.log("⚡ Claude Webex Bridge is running");
  console.log(`   Working directory: ${CLAUDE_WORKING_DIR}`);
  console.log(`   Max turns: ${CLAUDE_MAX_TURNS}`);
  console.log("   Listening for @mentions and direct messages");
});

framework.on("log", (msg: string) => {
  // suppress noisy framework logs in production
  if (process.env.DEBUG) console.log("[framework]", msg);
});

framework.start().catch((err: Error) => {
  console.error("Failed to start framework:", err.message);
  process.exit(1);
});
