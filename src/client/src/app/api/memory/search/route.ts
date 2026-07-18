import getMessage from "@/constants/messages";
import { withRouteAccess } from "@/lib/access/route-access";
import { searchMemories } from "@/lib/platform/memory";
import { getCurrentUser } from "@/lib/session";
import { MemoryDomain } from "@/types/memory";
import asaw from "@/utils/asaw";

async function POSTHandler(request: Request) {
	const { UNAUTHORIZED_USER, MALFORMED_INPUTS, MEMORY_QUERY_REQUIRED } =
		getMessage();

	const user = await getCurrentUser();
	if (!user) return Response.json(UNAUTHORIZED_USER, { status: 401 });

	let payload: Record<string, unknown>;
	try {
		payload = await request.json();
	} catch {
		return Response.json(MALFORMED_INPUTS, { status: 400 });
	}

	const query = typeof payload.query === "string" ? payload.query.trim() : "";
	if (!query) return Response.json(MEMORY_QUERY_REQUIRED, { status: 400 });

	const requestedUserId =
		typeof payload.user_id === "string" ? payload.user_id.trim() : "";
	const userId = requestedUserId || user.email || user.id;

	const domains = Array.isArray(payload.domains)
		? (payload.domains.filter(
				(domain) => typeof domain === "string"
		  ) as MemoryDomain[])
		: undefined;
	const topK = typeof payload.top_k === "number" ? payload.top_k : undefined;

	const [err, res] = await asaw(searchMemories({ query, userId, domains, topK }));

	if (err) {
		return Response.json(err?.message || err, { status: 502 });
	}

	return Response.json(res);
}

export const POST = withRouteAccess("memory.read", POSTHandler);
