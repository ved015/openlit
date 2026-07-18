"use client";
import FeaturePageHeader from "@/components/(playground)/feature-page-header";
import MemoryGraph from "@/components/(playground)/memory/memory-graph";
import MemoryList from "@/components/(playground)/memory/memory-list";
import MemoryStats from "@/components/(playground)/memory/memory-stats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CLIENT_EVENTS } from "@/constants/events";
import getMessage from "@/constants/messages";
import { getUserDetails } from "@/selectors/user";
import { useRootStore } from "@/store";
import { MemoryGraphData } from "@/types/memory";
import useFetchWrapper from "@/utils/hooks/useFetchWrapper";
import { Brain, RefreshCcw } from "lucide-react";
import { usePostHog } from "posthog-js/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function Memory() {
	const {
		MEMORY_EYEBROW,
		MEMORY_TITLE,
		MEMORY_PAGE_DESCRIPTION,
		MEMORY_USER_ID_LABEL,
		MEMORY_USER_ID_PLACEHOLDER,
		MEMORY_LOAD_BUTTON,
		MEMORY_SERVICE_UNREACHABLE,
	} = getMessage();

	const posthog = usePostHog();
	const userDetails = useRootStore(getUserDetails);
	const [userIdInput, setUserIdInput] = useState("");
	const [activeUserId, setActiveUserId] = useState("");
	const {
		data: graph,
		fireRequest,
		isFetched,
		isLoading,
	} = useFetchWrapper<MemoryGraphData>();

	const fetchGraph = useCallback(
		(targetUserId: string) => {
			const trimmed = targetUserId.trim();
			if (!trimmed) return;
			setActiveUserId(trimmed);
			fireRequest({
				requestType: "GET",
				url: `/api/memory/graph?user_id=${encodeURIComponent(trimmed)}`,
				failureCb: (err?: string) => {
					toast.error(err || MEMORY_SERVICE_UNREACHABLE, { id: "memory" });
				},
			});
		},
		[fireRequest, MEMORY_SERVICE_UNREACHABLE]
	);

	useEffect(() => {
		posthog?.capture(CLIENT_EVENTS.MEMORY_PAGE_VISITED);
	}, []);

	useEffect(() => {
		const email = userDetails?.email;
		if (email && !activeUserId) {
			setUserIdInput(email);
			fetchGraph(email);
		}
	}, [userDetails?.email]);

	return (
		<div className="flex w-full flex-col overflow-hidden">
			<FeaturePageHeader
				eyebrow={MEMORY_EYEBROW}
				title={MEMORY_TITLE}
				description={MEMORY_PAGE_DESCRIPTION}
				icon={<Brain className="size-4" />}
				actions={
					<div className="flex items-center gap-2">
						<Input
							value={userIdInput}
							onChange={(event) => setUserIdInput(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === "Enter") fetchGraph(userIdInput);
							}}
							placeholder={MEMORY_USER_ID_PLACEHOLDER}
							aria-label={MEMORY_USER_ID_LABEL}
							className="h-8 w-56"
						/>
						<Button
							size="sm"
							onClick={() => fetchGraph(userIdInput)}
							disabled={isLoading || !userIdInput.trim()}
						>
							<RefreshCcw className="mr-1.5 size-3.5" />
							{MEMORY_LOAD_BUTTON}
						</Button>
					</div>
				}
			/>
			<div className="flex w-full grow flex-col gap-4 overflow-y-auto p-4">
				<MemoryStats graph={graph} isLoading={isLoading} />
				<div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
					<div className="xl:col-span-2">
						<MemoryGraph
							graph={graph}
							isLoading={isLoading}
							isFetched={isFetched}
						/>
					</div>
					<MemoryList
						graph={graph}
						isGraphLoading={isLoading}
						isGraphFetched={isFetched}
						userId={activeUserId}
					/>
				</div>
			</div>
		</div>
	);
}
