export type ChatRole = "user" | "assistant" | "system";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  /** Relative vault path when this message came from a voice note, e.g. hq-chat/audio/….webm */
  audioRel?: string;
};

export type ChatThread = {
  version: 1;
  updatedAt: string;
  messages: ChatMessage[];
};
