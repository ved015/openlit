import IntermediateState from "@/components/(playground)/intermediate-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import getMessage from "@/constants/messages";
import {
	MemoryGraphData,
	MemoryGraphEdge,
	MemoryGraphNode,
} from "@/types/memory";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import {
	getDomainColor,
	getDomainLabel,
	getNodeContent,
	getNodeMetadataEntries,
	MEMORY_DOMAIN_ORDER,
} from "./constants";

const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 540;
const VIEW_PADDING = 44;
const GOLDEN_ANGLE = 2.399963;

type PositionedNode = {
	node: MemoryGraphNode;
	x: number;
	y: number;
	r: number;
};

function layoutNodes(nodes: MemoryGraphNode[]): PositionedNode[] {
	if (!nodes.length) return [];

	const raw = nodes.map((node, index) => {
		if (node.position_hint) {
			return {
				node,
				x: node.position_hint.x,
				y: node.position_hint.y,
				z: node.position_hint.z,
			};
		}
		// Golden-angle spiral fallback for nodes the server did not position.
		const radius = Math.sqrt(index + 1);
		return {
			node,
			x: Math.cos(index * GOLDEN_ANGLE) * radius,
			y: Math.sin(index * GOLDEN_ANGLE) * radius,
			z: 0,
		};
	});

	const xs = raw.map((p) => p.x);
	const ys = raw.map((p) => p.y);
	const zs = raw.map((p) => p.z);
	const minX = Math.min(...xs);
	const maxX = Math.max(...xs);
	const minY = Math.min(...ys);
	const maxY = Math.max(...ys);
	const minZ = Math.min(...zs);
	const maxZ = Math.max(...zs);

	const scaleX = (value: number) =>
		maxX === minX
			? VIEW_WIDTH / 2
			: VIEW_PADDING +
			  ((value - minX) / (maxX - minX)) * (VIEW_WIDTH - 2 * VIEW_PADDING);
	const scaleY = (value: number) =>
		maxY === minY
			? VIEW_HEIGHT / 2
			: VIEW_PADDING +
			  ((value - minY) / (maxY - minY)) * (VIEW_HEIGHT - 2 * VIEW_PADDING);
	const depth = (value: number) =>
		maxZ === minZ ? 0.5 : (value - minZ) / (maxZ - minZ);

	return raw
		.map((p) => ({
			node: p.node,
			x: scaleX(p.x),
			y: scaleY(p.y),
			r: 5 + depth(p.z) * 4,
		}))
		.sort((a, b) => a.r - b.r);
}

type MemoryGraphProps = {
	graph: MemoryGraphData | null;
	isLoading: boolean;
	isFetched: boolean;
};

export default function MemoryGraph({
	graph,
	isLoading,
	isFetched,
}: MemoryGraphProps) {
	const { MEMORY_GRAPH_TITLE, MEMORY_GRAPH_HINT, MEMORY_NO_MEMORIES } =
		getMessage();
	const [hovered, setHovered] = useState<PositionedNode | null>(null);
	const [selected, setSelected] = useState<PositionedNode | null>(null);

	const positioned = useMemo(() => layoutNodes(graph?.nodes || []), [graph]);

	const nodeById = useMemo(() => {
		const map: Record<string, PositionedNode> = {};
		positioned.forEach((p) => {
			map[p.node.id] = p;
		});
		return map;
	}, [positioned]);

	const edges = useMemo(
		() =>
			(graph?.edges || []).filter(
				(edge: MemoryGraphEdge) => nodeById[edge.source] && nodeById[edge.target]
			),
		[graph, nodeById]
	);

	const domainCounts = useMemo(() => {
		const counts: Record<string, number> = {};
		positioned.forEach(({ node }) => {
			counts[node.type] = (counts[node.type] || 0) + 1;
		});
		return counts;
	}, [positioned]);

	const activeNode = hovered || selected;

	return (
		<Card className="flex h-full flex-col">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
				<CardTitle className="text-sm font-medium text-stone-950 dark:text-stone-50">
					{MEMORY_GRAPH_TITLE}
				</CardTitle>
				<div className="flex items-center gap-4">
					{MEMORY_DOMAIN_ORDER.map((domain) => (
						<span
							key={domain}
							className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-300"
						>
							<span
								className="size-2.5 rounded-full"
								style={{ backgroundColor: getDomainColor(domain) }}
							/>
							{getDomainLabel(domain)}
							{domainCounts[domain] ? ` (${domainCounts[domain]})` : ""}
						</span>
					))}
				</div>
			</CardHeader>
			<CardContent className="flex grow flex-col p-4 pt-2">
				{isLoading && !positioned.length ? (
					<IntermediateState type="loading" classNames="grow" />
				) : !positioned.length && isFetched ? (
					<div className="flex grow items-center justify-center p-3 text-sm text-stone-500">
						{MEMORY_NO_MEMORIES}
					</div>
				) : (
					<>
						<div className="relative w-full">
							<svg
								viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
								className="w-full"
								role="img"
								aria-label={MEMORY_GRAPH_TITLE}
							>
								<g>
									{edges.map((edge, index) => {
										const source = nodeById[edge.source];
										const target = nodeById[edge.target];
										return (
											<line
												key={`${edge.source}-${edge.target}-${index}`}
												x1={source.x}
												y1={source.y}
												x2={target.x}
												y2={target.y}
												className="stroke-stone-400 dark:stroke-stone-600"
												strokeWidth={0.75 + edge.strength * 1.5}
												strokeOpacity={0.15 + edge.strength * 0.45}
											/>
										);
									})}
								</g>
								<g>
									{positioned.map((p) => {
										const isDimmed =
											!!selected && selected.node.id !== p.node.id;
										return (
											<g
												key={p.node.id}
												className="cursor-pointer"
												onMouseEnter={() => setHovered(p)}
												onMouseLeave={() => setHovered(null)}
												onClick={() =>
													setSelected((current) =>
														current?.node.id === p.node.id ? null : p
													)
												}
											>
												<circle cx={p.x} cy={p.y} r={p.r + 7} fill="transparent" />
												<circle
													cx={p.x}
													cy={p.y}
													r={p.r}
													fill={getDomainColor(p.node.type)}
													fillOpacity={isDimmed ? 0.35 : 1}
													strokeWidth={2}
													className="stroke-stone-100 dark:stroke-stone-900"
												/>
											</g>
										);
									})}
								</g>
							</svg>
							{activeNode ? (
								<div
									className="pointer-events-none absolute z-10 w-56 -translate-x-1/2 -translate-y-full rounded-md border border-stone-200 bg-stone-50 p-2 shadow-md dark:border-stone-800 dark:bg-stone-900"
									style={{
										left: `${(activeNode.x / VIEW_WIDTH) * 100}%`,
										top: `${((activeNode.y - activeNode.r - 10) / VIEW_HEIGHT) * 100}%`,
									}}
								>
									<p className="text-[11px] font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
										{getDomainLabel(activeNode.node.type)}
									</p>
									<p className="line-clamp-3 text-xs text-stone-950 dark:text-stone-50">
										{getNodeContent(activeNode.node)}
									</p>
								</div>
							) : null}
						</div>
						<p className="mt-1 text-center text-[11px] text-stone-500 dark:text-stone-400">
							{MEMORY_GRAPH_HINT}
						</p>
						{selected ? (
							<div className="mt-2 rounded-md border border-stone-200 p-3 dark:border-stone-800">
								<div className="flex items-start justify-between gap-2">
									<Badge
										variant="secondary"
										className="flex items-center gap-1.5"
									>
										<span
											className="size-2 rounded-full"
											style={{ backgroundColor: getDomainColor(selected.node.type) }}
										/>
										{getDomainLabel(selected.node.type)}
									</Badge>
									<button
										type="button"
										onClick={() => setSelected(null)}
										className="text-stone-500 hover:text-stone-950 dark:hover:text-stone-50"
									>
										<X className="size-4" />
									</button>
								</div>
								<p className="mt-2 text-sm text-stone-950 dark:text-stone-50">
									{getNodeContent(selected.node)}
								</p>
								<dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 md:grid-cols-2">
									{getNodeMetadataEntries(selected.node).map(([key, value]) => (
										<div key={key} className="flex gap-2 text-xs">
											<dt className="shrink-0 capitalize text-stone-500 dark:text-stone-400">
												{key}
											</dt>
											<dd className="truncate text-stone-700 dark:text-stone-300">
												{value}
											</dd>
										</div>
									))}
								</dl>
							</div>
						) : null}
					</>
				)}
			</CardContent>
		</Card>
	);
}
