import { NextResponse } from "next/server";
import { apiError, validationError } from "@/lib/api/response";
import { searchQuerySchema } from "@/lib/api/schemas";
import { searchAnime } from "@/lib/search/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    limit: url.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const results = await searchAnime(parsed.data.q, parsed.data.limit ?? 8);
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch (error) {
    console.error("search/anime failed", error);
    return apiError("generic", 500);
  }
}
