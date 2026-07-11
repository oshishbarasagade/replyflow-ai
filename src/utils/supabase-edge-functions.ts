
import { supabase } from "@/integrations/supabase/client";

export async function invokeEdgeFunction(
  functionName: string,
  options: {
    token: string;
    body?: any;
    method?: "GET" | "POST" | "PUT" | "DELETE";
    searchParams?: Record<string, string>;
  }
) {
  const { token, body, method = "POST", searchParams } = options;
  const url = new URL(`${supabase.supabaseUrl}/functions/v1/${functionName}`);
  
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  const headers: Record<string, string> = {
    "Authorization": `Bearer ${token}`,
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Edge function ${functionName} failed:`, errorText);
    throw new Error(`Edge function ${functionName} failed: ${response.status}`);
  }

  return response.json();
}
