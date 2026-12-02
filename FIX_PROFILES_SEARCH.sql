-- CHAT US: mamela ny kaonty efa tafiditra (authenticated) hitady profiles.
-- Tsy manokatra ny profiles ho an'ny olona tsy tafiditra (anon/public).
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.profiles TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Authenticated users can search profiles'
  ) THEN
    CREATE POLICY "Authenticated users can search profiles"
      ON public.profiles
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END
$$;
