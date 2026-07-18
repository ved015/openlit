import getMessage from "@/constants/messages";
import {
	MemoryGraphData,
	MemoryGraphInput,
	MemorySearchData,
	MemorySearchInput,
} from "@/types/memory";

const DEFAULT_XMEM_API_URL = "http://localhost:8000";
// Static dev key shipped in XMem's local env template (templates/xmem.env.local).
const DEFAULT_XMEM_API_KEY = "dev-xmem-key";

const MEMORY_DOMAINS = ["temporal", "profile", "summary"];

interface XMemEnvelope<T> {
	status: "ok" | "error";
	data?: T;
	error?: string | null;
}

function getBaseUrl() {
	return (process.env.XMEM_API_URL || DEFAULT_XMEM_API_URL).replace(/\/+$/, "");
}

async function xmemFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
	const { MEMORY_SERVICE_UNREACHABLE, MEMORY_SERVICE_ERROR } = getMessage();

	let response: Response;
	try {
		response = await fetch(`${getBaseUrl()}${path}`, {
			...init,
			headers: {
				Authorization: `Bearer ${process.env.XMEM_API_KEY || DEFAULT_XMEM_API_KEY}`,
				"Content-Type": "application/json",
				...(init.headers || {}),
			},
			cache: "no-store",
		});
	} catch {
		throw new Error(MEMORY_SERVICE_UNREACHABLE);
	}

	let envelope: XMemEnvelope<T>;
	try {
		envelope = await response.json();
	} catch {
		throw new Error(MEMORY_SERVICE_ERROR(response.status));
	}

	if (!response.ok || envelope.status !== "ok" || !envelope.data) {
		throw new Error(envelope.error || MEMORY_SERVICE_ERROR(response.status));
	}

	return envelope.data;
}

export async function searchMemories({
	query,
	userId,
	domains,
	topK,
}: MemorySearchInput): Promise<MemorySearchData> {
	const validDomains = (domains || []).filter((domain) =>
		MEMORY_DOMAINS.includes(domain)
	);

	return xmemFetch<MemorySearchData>("/v1/memory/search", {
		method: "POST",
		body: JSON.stringify({
			query,
			user_id: userId,
			domains: validDomains.length ? validDomains : MEMORY_DOMAINS,
			top_k: Math.min(Math.max(topK || 30, 1), 100),
		}),
	});
}

export async function getMemoryGraph({
	userId,
	limit = 0,
	offset = 0,
}: MemoryGraphInput): Promise<MemoryGraphData> {
	const params = new URLSearchParams({
		user_id: userId,
		limit: String(limit),
		offset: String(offset),
	});

	return xmemFetch<MemoryGraphData>(`/api/memory-graph?${params.toString()}`);
}
