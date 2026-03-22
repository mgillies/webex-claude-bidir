# Claude Webex Bridge

Bidirectional bridge between Cisco Webex and Claude Code. Send messages from Webex on any device, have them executed by Claude Code running on your Mac Mini (or any remote server).

## How it works

```
Laptop/Phone (Webex)  →  Webex API (WebSocket)  →  Mac Mini (this app)
                                                       ↓
                                                 claude -p (Agent SDK CLI)
                                                       ↓
                                                 Response → Webex thread
```

- **WebSocket mode** — no public IP, no port forwarding, no ngrok. The app opens an outbound WebSocket to Webex.
- **Multi-turn** — follow-up messages in the same Webex thread continue the same Claude Code session.
- **Two interaction modes** — @mention the bot in a space, or DM it directly.

## Prerequisites

- **Node.js 20+** on the Mac Mini
- **Claude Code CLI** installed and authenticated (`claude login`)
- A **Webex account** (free tier works)

## 1. Create the Webex Bot

1. Go to [developer.webex.com](https://developer.webex.com) and sign in
2. Click your avatar → **My Webex Apps** → **Create a New App** → **Create a Bot**
3. Fill in the bot name, username, and icon
4. Click **Add Bot** — you'll be shown the **Bot Access Token** once
5. Copy it immediately — this is your `WEBEX_ACCESS_TOKEN`

> If you lose the token, you can regenerate it from the bot's settings page.

## 2. Set Up on the Mac Mini

```bash
# Clone or copy this project
cd ~/webex-claude-bridge

# Install dependencies
npm install

# Create your .env file
cp .env.example .env
# Edit .env with your bot token and preferred working directory
```

Make sure Claude Code is authenticated:

```bash
claude login
# or verify with:
claude -p "say hello" --output-format json
```

## 3. Run It

```bash
# Development (with hot reload via tsx)
npm run dev

# Production
npm run build
npm start
```

You should see:

```
⚡ Claude Webex Bridge is running
   Working directory: /Users/matt/projects/my-project
   Max turns: 10
   Listening for @mentions and direct messages
```

## 4. Keep It Running

```bash
# Option A: tmux (simple)
tmux new -s claude-bridge
npm start
# Ctrl-B D to detach

# Option B: pm2 (robust)
npm install -g pm2
pm2 start dist/index.js --name claude-bridge
pm2 save
pm2 startup  # follow the instructions to auto-start on boot
```

## Usage

### @mention in a space

Add the bot to a Webex space, then mention it:

```
@Claude Code review the auth module for security issues
```

### Direct message

Open a DM with the bot — no @mention needed.

### Multi-turn conversations

Reply in the same Webex thread to continue the conversation. The bridge tracks Claude Code session IDs per thread, so context carries over.

## Configuration

| Env var | Required | Description |
|---------|----------|-------------|
| `WEBEX_ACCESS_TOKEN` | Yes | Bot Access Token from developer.webex.com |
| `CLAUDE_WORKING_DIR` | No | Working directory for Claude Code (default: `$HOME`) |
| `CLAUDE_MAX_TURNS` | No | Max agentic turns per request (default: `10`) |
| `DEBUG` | No | Set to any value to enable verbose framework logs |

## Troubleshooting

- **"Failed to spawn claude"** — Make sure `claude` is in your PATH. Try `which claude` in the same shell.
- **Auth errors** — Run `claude login` again on the Mac Mini.
- **Bot doesn't respond in a space** — Make sure you've @mentioned the bot and it has been added to the space.
- **Truncated responses** — Long outputs are capped at ~7,000 chars. You can adjust `truncateForWebex()` in `claude-bridge.ts`.
