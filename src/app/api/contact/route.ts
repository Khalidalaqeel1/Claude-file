export const dynamic = "force-dynamic";

// Removed endpoint.
export const GET = () => new Response("Gone", { status: 410 });
export const POST = GET;
