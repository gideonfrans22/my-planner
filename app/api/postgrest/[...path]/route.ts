import { auth } from "@/auth";
import { createPostgrestJwt } from "@/lib/postgrest-token";

const METHODS = ["GET", "POST", "PATCH", "DELETE"] as const;

async function handler(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const postgrestUrl = process.env.POSTGREST_URL;
  if (!postgrestUrl) {
    return new Response("Missing POSTGREST_URL", { status: 500 });
  }

  const { path } = await params;
  const requestUrl = new URL(request.url);
  const targetUrl = new URL(`${postgrestUrl.replace(/\/$/, "")}/${path.join("/")}`);
  requestUrl.searchParams.forEach((value, key) => targetUrl.searchParams.append(key, value));

  const token = await createPostgrestJwt(userId, session.user.role);
  const headers = new Headers(request.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.delete("host");

  const isGetOrDelete = request.method === "GET" || request.method === "DELETE";
  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: isGetOrDelete ? undefined : await request.text(),
  });

  return new Response(response.body, {
    status: response.status,
    headers: response.headers,
  });
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const DELETE = handler;

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: METHODS.join(", "),
    },
  });
}
