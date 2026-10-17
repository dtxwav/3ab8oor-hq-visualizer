export type DataStatus = "ok" | "empty" | "missing" | "error";

export type HqSourceFile = {
  key: string;
  label: string;
  path: string;
  status: DataStatus;
  error?: string;
};

export type ResearchTodo = {
  text: string;
  done: boolean;
  href?: string;
};

export type VaultItem = {
  id: string;
  created: string;
  target: string;
  source: string;
  status: string;
  file: string;
  title: string;
  excerpt: string;
};

export type ResearchDoc = {
  slug: string;
  title: string;
  statusLine: string;
  summary: string;
};

/** Life-area hubs — a note can belong to several (intersecting categories). */
export type LifeArea =
  | "now"
  | "shop"
  | "creative"
  | "startup"
  | "projects"
  | "life"
  | "memory"
  | "skills"
  | "inbox"
  | "research"
  | "pending";

export type VaultNote = {
  /** Relative path inside vault, posix-normalized */
  id: string;
  path: string;
  title: string;
  body: string;
  excerpt: string;
  /** Primary browse folder */
  primaryArea: LifeArea;
  /** All hubs this note wires into (intersecting) */
  areas: LifeArea[];
  tags: string[];
  links: string[];
  source: "vault" | "pending" | "seed";
};

export type BrowseArea = {
  id: LifeArea;
  label: string;
  description: string;
  notes: VaultNote[];
};

/** Hub / leaf kinds for the React Flow mind map. */
export type MindKind =
  | "hq"
  | "hub"
  | "shop"
  | "creative"
  | "startup"
  | "research"
  | "telegram"
  | "vault"
  | "todo"
  | "now"
  | "life"
  | "memory"
  | "projects"
  | "inbox"
  | "skills"
  | "pending";

export type GraphNode = {
  id: string;
  label: string;
  kind: MindKind;
  detail?: string;
  href?: string;
};

export type GraphEdge = {
  from: string;
  to: string;
  label?: string;
};

export type CalendarTimedEvent = {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  noteId?: string;
  kind?: "event" | "priority" | "deadline" | "chip";
};

export type CalendarDayChip = {
  id: string;
  title: string;
  date: string;
  noteId?: string;
  kind?: "event" | "priority" | "deadline" | "chip";
};

export type CalendarConfig = {
  timezone: string;
  events: CalendarTimedEvent[];
  dayChips: CalendarDayChip[];
};

export type PriorityQueueItem = {
  id: string;
  title: string;
  detail?: string;
  noteId?: string;
  source: "now" | "project" | "someday" | "creative" | "config";
};

export type HqSnapshot = {
  loadedAt: string;
  sourceRoot: string;
  /** True when reading a live basic-memory (or VAULT_PATH) tree */
  usingLiveVault: boolean;
  dataMode: "vault" | "mirror" | "seed";
  sources: HqSourceFile[];
  notes: VaultNote[];
  areas: BrowseArea[];
  nowBody: string;
  nowPriorities: string[];
  nowOpenLoops: string[];
  researchTodos: ResearchTodo[];
  captureTodos: ResearchTodo[];
  doneTodos: ResearchTodo[];
  vaultItems: VaultItem[];
  researchDocs: ResearchDoc[];
  notesMarkdown: string;
  stateMarkdown: string;
  creativeThread: {
    title: string;
    summary: string;
    body: string;
  } | null;
  /** Editable timed/day overlay (content/hq or vault calendar-events.json) */
  calendar: CalendarConfig;
  /** Active priorities / projects for calendar sidebar — not invented events */
  priorityQueue: PriorityQueueItem[];
  graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  errors: string[];
};
