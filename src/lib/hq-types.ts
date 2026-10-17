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
  | "now";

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

export type HqSnapshot = {
  loadedAt: string;
  sourceRoot: string;
  usingLiveStore: boolean;
  sources: HqSourceFile[];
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
  graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  errors: string[];
};
