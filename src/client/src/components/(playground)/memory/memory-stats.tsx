import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import getMessage from "@/constants/messages";
import { MemoryGraphData } from "@/types/memory";
import { useMemo } from "react";
import {
	getDomainColor,
	getDomainLabel,
	MEMORY_DOMAIN_ORDER,
} from "./constants";

type StatTileProps = {
	title: string;
	value: number;
	isLoading: boolean;
	dotColor?: string;
};

function StatTile({ title, value, isLoading, dotColor }: StatTileProps) {
	return (
		<Card>
			<CardHeader className="p-3 pb-1">
				<CardTitle className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
					{dotColor ? (
						<span
							className="size-2.5 shrink-0 rounded-full"
							style={{ backgroundColor: dotColor }}
						/>
					) : null}
					{title}
				</CardTitle>
			</CardHeader>
			<CardContent className="p-3 pt-0">
				{isLoading ? (
					<Skeleton className="h-7 w-12" />
				) : (
					<p className="text-xl font-semibold text-stone-950 dark:text-stone-50">
						{value}
					</p>
				)}
			</CardContent>
		</Card>
	);
}

type MemoryStatsProps = {
	graph: MemoryGraphData | null;
	isLoading: boolean;
};

export default function MemoryStats({ graph, isLoading }: MemoryStatsProps) {
	const { MEMORY_TOTAL_MEMORIES, MEMORY_CONNECTIONS } = getMessage();

	const domainCounts = useMemo(() => {
		const counts: Record<string, number> = {};
		(graph?.nodes || []).forEach((node) => {
			counts[node.type] = (counts[node.type] || 0) + 1;
		});
		return counts;
	}, [graph]);

	return (
		<div className="grid grid-cols-2 gap-3 md:grid-cols-5">
			<StatTile
				title={MEMORY_TOTAL_MEMORIES}
				value={graph?.total_memories || 0}
				isLoading={isLoading}
			/>
			<StatTile
				title={MEMORY_CONNECTIONS}
				value={graph?.edges?.length || 0}
				isLoading={isLoading}
			/>
			{MEMORY_DOMAIN_ORDER.map((domain) => (
				<StatTile
					key={domain}
					title={getDomainLabel(domain)}
					value={domainCounts[domain] || 0}
					isLoading={isLoading}
					dotColor={getDomainColor(domain)}
				/>
			))}
		</div>
	);
}
