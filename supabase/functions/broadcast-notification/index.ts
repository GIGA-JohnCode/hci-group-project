/**
 * Supabase Edge Function: broadcast-notification
 *
 * Server-side OneSignal push. Keeps the REST API key off the client.
 *
 * Deploy:
 *   supabase functions deploy broadcast-notification
 *
 * Set secrets (if not already set for send-notifications):
 *   supabase secrets set ONESIGNAL_APP_ID=<your-app-id>
 *   supabase secrets set ONESIGNAL_REST_API_KEY=<your-rest-api-key>
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID")!;
const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface BroadcastRequest {
  heading: string;
  content: string;
  excludeUserId?: string;
  data?: Record<string, string>;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const body: BroadcastRequest = await req.json();

    // Fetch all user IDs
    const { data: profiles, error: profileErr } = await supabase
      .from("profiles")
      .select("id");

    if (profileErr) {
      console.error("[broadcast-notification] profile fetch error:", profileErr);
      return new Response(JSON.stringify({ error: profileErr.message }), { status: 500 });
    }

    const allIds: string[] = (profiles ?? []).map((p) => p.id);
    const targetIds = body.excludeUserId
      ? allIds.filter((id) => id !== body.excludeUserId)
      : allIds;

    if (targetIds.length === 0) {
      return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
    }

    const payload: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      include_external_user_ids: targetIds,
      channel_for_external_user_ids: "push",
      headings: { en: body.heading },
      contents: { en: body.content },
    };
    if (body.data) {
      payload.data = body.data;
    }

    const res = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`[broadcast-notification] OneSignal error ${res.status}:`, text);
      return new Response(JSON.stringify({ error: text }), { status: res.status });
    }

    return new Response(JSON.stringify({ sent: targetIds.length }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[broadcast-notification] error:", err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
