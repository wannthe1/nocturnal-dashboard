import { createClient } from "@supabase/supabase-js";

// Supabase's free plan pauses a project after about a week without activity.
// Vercel calls this once a day (see vercel.json) so the database always counts as active.
// It runs one tiny query and returns no data. Row Level Security still applies, so the
// public key can't read any rows; the request alone is enough to count as activity.
export async function GET(request: Request) {
  // When CRON_SECRET is set on Vercel, Vercel sends it with every scheduled call,
  // so nobody else can trigger this endpoint.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await supabase.from("restaurants").select("id", { head: true, count: "exact" });

  if (error) {
    console.error("[keep-alive] Supabase query failed:", error.message);
    return Response.json({ ok: false }, { status: 502 });
  }
  return Response.json({ ok: true });
}
