import getMessage from "@/constants/messages";
import { withRouteAccess } from "@/lib/access/route-access";
import { getMemoryGraph } from "@/lib/platform/memory";
import { getCurrentUser } from "@/lib/session";
import asaw from "@/utils/asaw";

async function GETHandler(request: Request) {
	const { UNAUTHORIZED_USER, MALFORMED_INPUTS } = getMessage();

	const user = await getCurrentUser();
	if (!user) return Response.json(UNAUTHORIZED_USER, { status: 401 });

	const searchParams = new URL(request.url).searchParams;
	const userId = searchParams.get("user_id")?.trim() || user.email || user.id;

	const limit = Number(searchParams.get("limit") || 0);
	const offset = Number(searchParams.get("offset") || 0);
	if (
		!Number.isInteger(limit) ||
		limit < 0 ||
		!Number.isInteger(offset) ||
		offset < 0
	) {
		return Response.json(MALFORMED_INPUTS, { status: 400 });
	}

	const [err, res] = await asaw(getMemoryGraph({ userId, limit, offset }));

	if (err) {
		return Response.json(err?.message || err, { status: 502 });
	}

	return Response.json(res);
}

export const GET = withRouteAccess("memory.read", GETHandler);
