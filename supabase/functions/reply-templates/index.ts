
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
      // List all templates
      const { data, error } = await supabase
        .from("reply_templates")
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
      // Create template
      const { name, content, category } = await req.json();

      if (!name?.trim() || !content?.trim()) {
        return new Response(
          JSON.stringify({ data: null, error: "Name and content are required" }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
          }
        );
      }

      const { data, error } = await supabase
        .from("reply_templates")
        .insert({
          user_id: userId,
          name: name.trim(),
          content: content.trim(),
          category: category || "general",
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return new Response(
        JSON.stringify({ data, error: null }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 201,
        }
      );
    } else if (req.method === "PUT" && action === "update") {
      // Update template
      const { id, name, content, category } = await req.json();

      if (!id) {
        return new Response(
          JSON.stringify({ data: null, error: "Template ID is required" }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
          }
        );
      }

      const { data, error } = await supabase
        .from("reply_templates")
        .update({
          name: name?.trim(),
          content: content?.trim(),
          category,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single();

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
    } else if (req.method === "DELETE" && action === "delete") {
      // Delete template
      const { id } = await req.json();

      if (!id) {
        return new Response(
          JSON.stringify({ data: null, error: "Template ID is required" }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400,
          }
        );
      }

      const { error } = await supabase
        .from("reply_templates")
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
    console.error("reply-templates error:", error);
    return new Response(
      JSON.stringify({ data: null, error: error instanceof Error ? error.message : "Unknown error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
