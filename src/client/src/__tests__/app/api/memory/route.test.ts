jest.mock("@/lib/session", () => ({
	getCurrentUser: jest.fn(),
}));
jest.mock("@/lib/platform/memory", () => ({
	searchMemories: jest.fn(),
	getMemoryGraph: jest.fn(),
}));

import { POST as searchPOST } from "@/app/api/memory/search/route";
import { GET as graphGET } from "@/app/api/memory/graph/route";
import { getMemoryGraph, searchMemories } from "@/lib/platform/memory";
import { getCurrentUser } from "@/lib/session";

class TestResponse {
	status: number;
	private body: unknown;

	constructor(body?: unknown, init?: { status?: number }) {
		this.body = body;
		this.status = init?.status ?? 200;
	}

	static json(body: unknown, init?: { status?: number }) {
		return new TestResponse(body, init);
	}

	async json() {
		return this.body;
	}
}

(global as any).Response = TestResponse;

const USER = { id: "user-1", email: "user@example.com" };

function makePostRequest(body?: Record<string, unknown>) {
	return {
		json: body
			? jest.fn().mockResolvedValue(body)
			: jest.fn().mockRejectedValue(new Error("invalid json")),
	} as unknown as Request;
}

function makeGetRequest(queryString = "") {
	return {
		url: `http://localhost:3000/api/memory/graph${queryString}`,
	} as unknown as Request;
}

describe("/api/memory/search", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		(getCurrentUser as jest.Mock).mockResolvedValue(USER);
	});

	it("rejects unauthenticated requests", async () => {
		(getCurrentUser as jest.Mock).mockResolvedValue(null);

		const response = await searchPOST(makePostRequest({ query: "hobbies" }));

		expect(response.status).toBe(401);
		expect(searchMemories).not.toHaveBeenCalled();
	});

	it("rejects invalid JSON bodies", async () => {
		const response = await searchPOST(makePostRequest());

		expect(response.status).toBe(400);
		expect(searchMemories).not.toHaveBeenCalled();
	});

	it("rejects empty queries", async () => {
		const response = await searchPOST(makePostRequest({ query: "   " }));

		expect(response.status).toBe(400);
		expect(searchMemories).not.toHaveBeenCalled();
	});

	it("defaults the user id to the session user's email", async () => {
		(searchMemories as jest.Mock).mockResolvedValue({ results: [], total: 0 });

		const response = await searchPOST(makePostRequest({ query: "hobbies" }));

		expect(response.status).toBe(200);
		expect(searchMemories).toHaveBeenCalledWith(
			expect.objectContaining({ query: "hobbies", userId: USER.email })
		);
	});

	it("honours an explicit user_id override", async () => {
		(searchMemories as jest.Mock).mockResolvedValue({ results: [], total: 0 });

		await searchPOST(
			makePostRequest({ query: "hobbies", user_id: "someone-else" })
		);

		expect(searchMemories).toHaveBeenCalledWith(
			expect.objectContaining({ userId: "someone-else" })
		);
	});

	it("maps memory service failures to 502", async () => {
		(searchMemories as jest.Mock).mockRejectedValue(new Error("boom"));

		const response = await searchPOST(makePostRequest({ query: "hobbies" }));

		expect(response.status).toBe(502);
	});
});

describe("/api/memory/graph", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		(getCurrentUser as jest.Mock).mockResolvedValue(USER);
	});

	it("rejects unauthenticated requests", async () => {
		(getCurrentUser as jest.Mock).mockResolvedValue(null);

		const response = await graphGET(makeGetRequest());

		expect(response.status).toBe(401);
		expect(getMemoryGraph).not.toHaveBeenCalled();
	});

	it("rejects malformed pagination params", async () => {
		const response = await graphGET(makeGetRequest("?limit=abc"));

		expect(response.status).toBe(400);
		expect(getMemoryGraph).not.toHaveBeenCalled();
	});

	it("defaults the user id to the session user's email", async () => {
		(getMemoryGraph as jest.Mock).mockResolvedValue({ nodes: [], edges: [] });

		const response = await graphGET(makeGetRequest());

		expect(response.status).toBe(200);
		expect(getMemoryGraph).toHaveBeenCalledWith(
			expect.objectContaining({ userId: USER.email })
		);
	});

	it("honours an explicit user_id override", async () => {
		(getMemoryGraph as jest.Mock).mockResolvedValue({ nodes: [], edges: [] });

		await graphGET(makeGetRequest("?user_id=someone-else"));

		expect(getMemoryGraph).toHaveBeenCalledWith(
			expect.objectContaining({ userId: "someone-else" })
		);
	});

	it("maps memory service failures to 502", async () => {
		(getMemoryGraph as jest.Mock).mockRejectedValue(new Error("boom"));

		const response = await graphGET(makeGetRequest());

		expect(response.status).toBe(502);
	});
});
