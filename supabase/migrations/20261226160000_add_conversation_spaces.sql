-- Organize conversations into user-owned projects and folders.
CREATE TABLE IF NOT EXISTS public.conversation_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  kind TEXT NOT NULL CHECK (kind IN ('project', 'folder')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS conversation_spaces_user_kind_updated_idx
  ON public.conversation_spaces (user_id, kind, updated_at DESC);

ALTER TABLE public.conversation_spaces ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_spaces TO authenticated;
GRANT ALL ON public.conversation_spaces TO service_role;

CREATE POLICY "Users manage own conversation spaces"
  ON public.conversation_spaces
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS space_id UUID
  REFERENCES public.conversation_spaces(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS conversations_user_space_updated_idx
  ON public.conversations (user_id, space_id, updated_at DESC);
