import IntermediateState from "@/components/(playground)/intermediate-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import getMessage from "@/constants/messages";
import { MemoryGraphData, MemorySearchData } from "@/types/memory";
import useFetchWrapper from "@/utils/hooks/useFetchWrapper";
import { SearchIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import {
	getDomainColor,
	getDomainLabel,
	getMetadataBadges,
	getNodeContent,
} from "./constants";

type MemoryListItem = {
	key: string;
	domain: string;
	content: string;
	score?: number;
	badges: string[];
};

type MemoryListProps = {
	graph: MemoryGraphData | null;
	isGraphLoading: boolean;
	isGraphFetched: boolean;
	userId: string;
};

export default function MemoryList({
	graph,
	isGraphLoading,
	isGraphFetched,
	userId,
}: MemoryListProps) {
	const {
		MEMORY_LIST_TITLE,
		MEMORY_SEARCH_PLACEHOLDER,
		MEMORY_CLEAR_SEARCH,
		MEMORY_SEARCH_RESULTS,
		MEMORY_NO_MEMORIES,
		MEMORY_SERVICE_UNREACHABLE,
		MEMORY_SCORE_LABEL,
	} = getMessage();

	const [query, setQuery] = useState("");
	const [activeQuery, setActiveQuery] = useState("");
	const { data, fireRequest, isLoading } = useFetchWrapper<MemorySearchData>();

	const runSearch = useCallback(() => {
		const trimmed = query.trim();
		if (!trimmed || !userId) return;
		setActiveQuery(trimmed);
		fireRequest({
			requestType: "POST",
			url: "/api/memory/search",
			body: JSON.stringify({ query: trimmed, user_id: userId }),
			failureCb: (err?: string) => {
				toast.error(err || MEMORY_SERVICE_UNREACHABLE, { id: "memory-search" });
			},
		});
	}, [query, userId, fireRequest, MEMORY_SERVICE_UNREACHABLE]);

	const clearSearch = useCallback(() => {
		setQuery("");
		setActiveQuery("");
	}, []);

	const items: MemoryListItem[] = useMemo(() => {
		if (activeQuery) {
			return (data?.results || []).map((record, index) => ({
				key: `search-${index}`,
				domain: record.domain,
				content: record.content,
				score: record.score,
				badges: getMetadataBadges(record.domain, record.metadata || {}),
			}));
		}
		return (graph?.nodes || []).map((node) => ({
			key: node.id,
			domain: node.type,
			content: getNodeContent(node),
			badges: getMetadataBadges(node.type, node.metadata || {}),
		}));
	}, [activeQuery, data, graph]);

	const isListLoading = activeQuery ? isLoading : isGraphLoading;

	return (
		<Card className="flex h-full flex-col overflow-hidden">
			<CardHeader className="space-y-2 p-4 pb-2">
				<CardTitle className="flex items-center justify-between text-sm font-medium text-stone-950 dark:text-stone-50">
					{MEMORY_LIST_TITLE}
					{activeQuery ? (
						<span className="text-xs font-normal text-stone-500 dark:text-stone-400">
							{MEMORY_SEARCH_RESULTS(items.length)}
						</span>
					) : null}
				</CardTitle>
				<div className="flex items-center gap-2">
					<Input
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter") runSearch();
						}}
						placeholder={MEMORY_SEARCH_PLACEHOLDER}
						className="h-8"
					/>
					<Button
						size="sm"
						variant="outline"
						onClick={runSearch}
						disabled={isLoading || !query.trim() || !userId}
					>
						<SearchIcon className="size-4" />
					</Button>
					{activeQuery ? (
						<Button size="sm" variant="ghost" onClick={clearSearch}>
							{MEMORY_CLEAR_SEARCH}
						</Button>
					) : null}
				</div>
			</CardHeader>
			<CardContent className="grow overflow-y-auto p-4 pt-2">
				{isListLoading ? (
					<IntermediateState type="loading" />
				) : !items.length && (activeQuery || isGraphFetched) ? (
					<div className="flex w-full items-center justify-center p-3 text-sm text-stone-500">
						{MEMORY_NO_MEMORIES}
					</div>
				) : (
					<ul className="divide-y divide-stone-200 dark:divide-stone-800">
						{items.map((item) => (
							<li key={item.key} className="flex gap-2.5 py-2.5">
								<span
									className="mt-1.5 size-2.5 shrink-0 rounded-full"
									style={{ backgroundColor: getDomainColor(item.domain) }}
								/>
								<div className="min-w-0">
									<p className="text-sm text-stone-950 dark:text-stone-50">
										{item.content}
									</p>
									<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400">
										<span>{getDomainLabel(item.domain)}</span>
										{item.badges.map((badge, badgeIndex) => (
											<span
												key={`${item.key}-${badgeIndex}`}
												className="rounded-full bg-stone-100 px-1.5 py-0.5 dark:bg-stone-800"
											>
												{badge}
											</span>
										))}
										{typeof item.score === "number" ? (
											<span>
												{MEMORY_SCORE_LABEL}: {item.score.toFixed(3)}
											</span>
										) : null}
									</div>
								</div>
							</li>
						))}
					</ul>
				)}
			</CardContent>
		</Card>
	);
}
