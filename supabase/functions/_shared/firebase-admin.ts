
import { initializeApp, cert } from "https://esm.sh/firebase-admin@12.7.0/app";
import { getAuth } from "https://esm.sh/firebase-admin@12.7.0/auth";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// Initialize Firebase Admin
const firebaseServiceAccount = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_KEY");
if (!firebaseServiceAccount) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY environment variable is required");
}

const serviceAccount = JSON.parse(firebaseServiceAccount);
const firebaseApp = initializeApp({
  credential: cert(serviceAccount),
});
const auth = getAuth(firebaseApp);

// Initialize Supabase Service Role Client
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/**
 * Verify Firebase ID token and return the decoded token
 */
export async function verifyFirebaseIdToken(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Missing or invalid Authorization header");
  }

  const idToken = authHeader.replace("Bearer ", "");
  const decodedToken = await auth.verifyIdToken(idToken);
  return decodedToken;
}

export { auth, supabase, firebaseApp };
