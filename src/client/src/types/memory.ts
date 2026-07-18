export type MemoryDomain = "temporal" | "profile" | "summary";

export interface MemorySourceRecord {
	domain: MemoryDomain | string;
	content: string;
	score: number;
	metadata: Record<string, unknown>;
}

export interface MemorySearchData {
	results: MemorySourceRecord[];
	total: number;
}

export interface MemoryGraphPosition {
	x: number;
	y: number;
	z: number;
}

export interface MemoryGraphNode {
	id: string;
	type: MemoryDomain | string;
	label: string;
	metadata: Record<string, unknown>;
	position_hint?: MemoryGraphPosition | null;
}

export interface MemoryGraphEdge {
	source: string;
	target: string;
	type: "temporal" | "semantic" | "date_cluster" | string;
	strength: number;
}

export interface MemoryGraphData {
	nodes: MemoryGraphNode[];
	edges: MemoryGraphEdge[];
	total_memories: number;
	domains: string[];
	limit: number;
	offset: number;
	has_more: boolean;
}

export interface MemorySearchInput {
	query: string;
	userId: string;
	domains?: MemoryDomain[];
	topK?: number;
}

export interface MemoryGraphInput {
	userId: string;
	limit?: number;
	offset?: number;
}
