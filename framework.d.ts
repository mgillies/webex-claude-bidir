declare module "webex-node-bot-framework" {
  interface FrameworkConfig {
    token: string;
    webhookUrl?: string;
    port?: number;
    removeDeviceRegistrations?: boolean;
  }

  interface WebexMessage {
    id: string;
    roomId: string;
    roomType: "direct" | "group";
    parentId?: string;
    text?: string;
    personId: string;
    personEmail: string;
    created: string;
  }

  interface Trigger {
    type: string;
    text: string;
    message: WebexMessage;
    person: { id: string; displayName: string; emails: string[] };
    phrase?: string;
  }

  interface Bot {
    say(text: string): Promise<WebexMessage>;
    say(options: { text?: string; markdown?: string }): Promise<WebexMessage>;
    reply(replyTo: WebexMessage, text: string): Promise<WebexMessage>;
    reply(replyTo: WebexMessage, options: { text?: string; markdown?: string }): Promise<WebexMessage>;
    roomId: string;
  }

  type HearCallback = (bot: Bot, trigger: Trigger) => void | Promise<void>;

  class Framework {
    constructor(config: FrameworkConfig);
    hears(pattern: string | RegExp, callback: HearCallback): void;
    on(event: string, callback: (...args: any[]) => void): void;
    start(): Promise<void>;
    stop(): Promise<void>;
  }

  export = Framework;
}
