/**
 * Maps Webex thread parent IDs to Claude Code session IDs
 * so follow-up messages in the same thread continue the same Claude conversation.
 */

interface SessionEntry {
  sessionId: string;
  lastUsed: number;
  roomId: string;
}

const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

class SessionStore {
  private sessions = new Map<string, SessionEntry>();

  /** Get a Claude Code session ID for a given Webex thread */
  get(threadId: string): string | undefined {
    const entry = this.sessions.get(threadId);
    if (!entry) return undefined;

    if (Date.now() - entry.lastUsed > SESSION_TTL_MS) {
      this.sessions.delete(threadId);
      return undefined;
    }

    entry.lastUsed = Date.now();
    return entry.sessionId;
  }

  /** Store a Claude Code session ID for a Webex thread */
  set(threadId: string, sessionId: string, roomId: string): void {
    this.sessions.set(threadId, {
      sessionId,
      lastUsed: Date.now(),
      roomId,
    });
  }

  /** Remove expired sessions */
  prune(): void {
    const now = Date.now();
    for (const [key, entry] of this.sessions) {
      if (now - entry.lastUsed > SESSION_TTL_MS) {
        this.sessions.delete(key);
      }
    }
  }

  /** Number of active sessions */
  get size(): number {
    return this.sessions.size;
  }
}

export const sessionStore = new SessionStore();

// Prune expired sessions every 30 minutes
setInterval(() => sessionStore.prune(), 30 * 60 * 1000);
