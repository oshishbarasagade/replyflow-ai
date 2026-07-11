
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verifyFirebaseIdToken, supabase } from "../_shared/firebase-admin.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://replyflow-ai-lemon.vercel.app",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    const decodedToken = await verifyFirebaseIdToken(authHeader);
    const userId = decodedToken.uid;
    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (req.method === "GET" || action === "list") {
      // List all alerts
      const { data, error } = await supabase
        .from("keyword_alerts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return new Response(
        JSON.stringify({ data, error: null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    } else if (req.method === "POST" && action === "create") {
      // Create alert
      const { keyword } = await req.json();

      if (!keyword?.trim()) {
        return new Response(
          JSON.stringify({ data: null, error: "Keyword is required" }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
          }
        );
      }

      const { data, error } = await supabase
        .from("keyword_alerts")
        .insert({
          user_id: userId,
          keyword: keyword.trim().toLowerCase(),
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          return new Response(
            JSON.stringify({ data: null, error: "Keyword already exists" }),
            {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
              status: 409,
            }
          );
        }
        throw error;
      }

      return new Response(
        JSON.stringify({ data, error: null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 201,
        }
      );
    } else if (req.method === "DELETE" && action === "delete") {
      // Delete alert
      const { id } = await req.json();

      if (!id) {
        return new Response(
          JSON.stringify({ data: null, error: "Alert ID is required" }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
          }
        );
      }

      const { error } = await supabase
        .from("keyword_alerts")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) {
        throw error;
      }

      return new Response(
        JSON.stringify({ data: null, error: null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    } else {
      return new Response(
        JSON.stringify({ data: null, error: "Invalid request" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        }
      );
    }
  } catch (error) {
    console.error("keyword-alerts error:", error);
    return new Response(
      JSON.stringify({ data: null, error: error instanceof Error ? error.message : "Unknown error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
