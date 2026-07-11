CREATE TABLE public.keyword_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  keyword TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, keyword)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.keyword_alerts TO authenticated;
GRANT ALL ON public.keyword_alerts TO service_role;

ALTER TABLE public.keyword_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own keyword alerts"
  ON public.keyword_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own keyword alerts"
  ON public.keyword_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own keyword alerts"
  ON public.keyword_alerts FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own keyword alerts"
  ON public.keyword_alerts FOR UPDATE
  USING (auth.uid() = user_id);