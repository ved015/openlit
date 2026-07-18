import getMessage from "@/constants/messages";
import { MemoryDomain, MemoryGraphNode } from "@/types/memory";

export const MEMORY_DOMAIN_ORDER: MemoryDomain[] = [
	"temporal",
	"profile",
	"summary",
];

// Categorical palette validated for CVD separation (ΔE ≥ 12), chroma and
// lightness bands, and ≥ 3:1 contrast on both the light and dark stone surfaces.
export const MEMORY_DOMAIN_COLORS: Record<MemoryDomain, string> = {
	temporal: "#2563EB",
	profile: "#EA580C",
	summary: "#0D9488",
};

const FALLBACK_DOMAIN_COLOR = "#78716C"; // stone-500

export function getDomainColor(domain: string): string {
	return MEMORY_DOMAIN_COLORS[domain as MemoryDomain] || FALLBACK_DOMAIN_COLOR;
}

export function getDomainLabel(domain: string): string {
	const { MEMORY_DOMAIN_TEMPORAL, MEMORY_DOMAIN_PROFILE, MEMORY_DOMAIN_SUMMARY } =
		getMessage();
	const labels: Record<MemoryDomain, string> = {
		temporal: MEMORY_DOMAIN_TEMPORAL,
		profile: MEMORY_DOMAIN_PROFILE,
		summary: MEMORY_DOMAIN_SUMMARY,
	};
	return labels[domain as MemoryDomain] || domain;
}

export function getNodeContent(node: MemoryGraphNode): string {
	const metadata = node.metadata || {};
	if (typeof metadata.content === "string" && metadata.content)
		return metadata.content;
	if (typeof metadata.description === "string" && metadata.description)
		return metadata.description;
	return node.label;
}

const HIDDEN_METADATA_KEYS = new Set(["embedding", "content", "description"]);

export function getNodeMetadataEntries(
	node: MemoryGraphNode
): Array<[string, string]> {
	return Object.entries(node.metadata || {})
		.filter(
			([key, value]) =>
				!HIDDEN_METADATA_KEYS.has(key) &&
				(typeof value === "string" || typeof value === "number") &&
				String(value).length > 0
		)
		.map(([key, value]) => [key.replaceAll("_", " "), String(value)]);
}

export function getMetadataBadges(
	domain: string,
	metadata: Record<string, unknown>
): string[] {
	const badges: string[] = [];
	if (domain === "temporal") {
		if (typeof metadata.event_name === "string" && metadata.event_name)
			badges.push(metadata.event_name);
		if (typeof metadata.date === "string" && metadata.date)
			badges.push(metadata.date);
	} else {
		if (typeof metadata.topic === "string" && metadata.topic)
			badges.push(metadata.topic);
		if (typeof metadata.sub_topic === "string" && metadata.sub_topic)
			badges.push(metadata.sub_topic);
		if (typeof metadata.main_content === "string" && metadata.main_content)
			badges.push(metadata.main_content);
	}
	return badges.slice(0, 3);
}
