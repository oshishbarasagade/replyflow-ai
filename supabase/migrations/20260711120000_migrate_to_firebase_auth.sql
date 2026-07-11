
-- Migration: Convert to Firebase Auth
-- Step 1: Remove foreign key constraint from youtube_tokens
ALTER TABLE public.youtube_tokens DROP CONSTRAINT IF EXISTS youtube_tokens_user_id_fkey;

-- Step 2: Change user_id column type from UUID to TEXT for all tables
ALTER TABLE public.youtube_tokens ALTER COLUMN user_id TYPE TEXT;
ALTER TABLE public.reply_templates ALTER COLUMN user_id TYPE TEXT;
ALTER TABLE public.keyword_alerts ALTER COLUMN user_id TYPE TEXT;

-- Step 3: Update RLS policies to use a function to check Firebase UID (but for now, we'll use service role, but keep RLS enabled for future)
-- Since we're using service role in Edge Functions, we can keep policies but they won't be used, but let's update them to use current_setting('firebase.uid') for future use
-- First, create a helper function to get Firebase UID
CREATE OR REPLACE FUNCTION current_firebase_uid() 
RETURNS TEXT AS $$
BEGIN
  RETURN current_setting('firebase.uid', true);
END;
$$ LANGUAGE plpgsql STABLE;

-- Update youtube_tokens policies
DROP POLICY IF EXISTS "Users can read own tokens" ON public.youtube_tokens;
DROP POLICY IF EXISTS "Users can insert own tokens" ON public.youtube_tokens;
DROP POLICY IF EXISTS "Users can update own tokens" ON public.youtube_tokens;
DROP POLICY IF EXISTS "Users can delete own tokens" ON public.youtube_tokens;

CREATE POLICY "Users can read own tokens"
  ON public.youtube_tokens FOR SELECT
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can insert own tokens"
  ON public.youtube_tokens FOR INSERT
  WITH CHECK (current_firebase_uid() = user_id);

CREATE POLICY "Users can update own tokens"
  ON public.youtube_tokens FOR UPDATE
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can delete own tokens"
  ON public.youtube_tokens FOR DELETE
  USING (current_firebase_uid() = user_id);

-- Update reply_templates policies
DROP POLICY IF EXISTS "Users can view their own templates" ON public.reply_templates;
DROP POLICY IF EXISTS "Users can create their own templates" ON public.reply_templates;
DROP POLICY IF EXISTS "Users can update their own templates" ON public.reply_templates;
DROP POLICY IF EXISTS "Users can delete their own templates" ON public.reply_templates;

CREATE POLICY "Users can view their own templates"
  ON public.reply_templates FOR SELECT
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can create their own templates"
  ON public.reply_templates FOR INSERT
  WITH CHECK (current_firebase_uid() = user_id);

CREATE POLICY "Users can update their own templates"
  ON public.reply_templates FOR UPDATE
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can delete their own templates"
  ON public.reply_templates FOR DELETE
  USING (current_firebase_uid() = user_id);

-- Update keyword_alerts policies
DROP POLICY IF EXISTS "Users can view their own keyword alerts" ON public.keyword_alerts;
DROP POLICY IF EXISTS "Users can create their own keyword alerts" ON public.keyword_alerts;
DROP POLICY IF EXISTS "Users can delete their own keyword alerts" ON public.keyword_alerts;
DROP POLICY IF EXISTS "Users can update their own keyword alerts" ON public.keyword_alerts;

CREATE POLICY "Users can view their own keyword alerts"
  ON public.keyword_alerts FOR SELECT
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can create their own keyword alerts"
  ON public.keyword_alerts FOR INSERT
  WITH CHECK (current_firebase_uid() = user_id);

CREATE POLICY "Users can delete their own keyword alerts"
  ON public.keyword_alerts FOR DELETE
  USING (current_firebase_uid() = user_id);

CREATE POLICY "Users can update their own keyword alerts"
  ON public.keyword_alerts FOR UPDATE
  USING (current_firebase_uid() = user_id);
