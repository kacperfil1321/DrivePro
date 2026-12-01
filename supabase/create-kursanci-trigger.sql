CREATE OR REPLACE FUNCTION public.create_kursant_for_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.kursanci (imie, nazwisko, data_urodzenia, telefon, email)
  VALUES (
    NEW.raw_user_meta_data ->> 'imie',
    NEW.raw_user_meta_data ->> 'nazwisko',
    NULLIF(NEW.raw_user_meta_data ->> 'data_urodzenia', '')::date,
    NEW.raw_user_meta_data ->> 'telefon',
    NEW.email
  );
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_kursant_for_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_kursanci ON auth.users;
CREATE TRIGGER on_auth_user_created_kursanci
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_kursant_for_auth_user();

CREATE OR REPLACE FUNCTION public.update_kursant_from_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.kursanci
  SET
    imie = NEW.raw_user_meta_data ->> 'imie',
    nazwisko = NEW.raw_user_meta_data ->> 'nazwisko',
    telefon = NEW.raw_user_meta_data ->> 'telefon'
  WHERE lower(email) = lower(NEW.email);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No kursanci row found for auth user %', NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_kursant_from_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_updated_kursanci ON auth.users;
CREATE TRIGGER on_auth_user_updated_kursanci
  AFTER UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW
  WHEN (OLD.raw_user_meta_data IS DISTINCT FROM NEW.raw_user_meta_data)
  EXECUTE FUNCTION public.update_kursant_from_auth_user();

ALTER TABLE public.kursanci ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON TABLE public.kursanci TO authenticated;

DROP POLICY IF EXISTS kursanci_select_own_profile ON public.kursanci;
CREATE POLICY kursanci_select_own_profile
  ON public.kursanci
  FOR SELECT
  TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS kursanci_update_own_profile ON public.kursanci;
CREATE POLICY kursanci_update_own_profile
  ON public.kursanci
  FOR UPDATE
  TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'))
  WITH CHECK (lower(email) = lower(auth.jwt() ->> 'email'));

ALTER TABLE public.jazdy ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.jazdy TO authenticated;

DROP POLICY IF EXISTS jazdy_select_own_kursant ON public.jazdy;
CREATE POLICY jazdy_select_own_kursant
  ON public.jazdy
  FOR SELECT
  TO authenticated
  USING (
    id_kursanta IN (
      SELECT id
      FROM public.kursanci
      WHERE lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS jazdy_select_own_instruktor ON public.jazdy;
CREATE POLICY jazdy_select_own_instruktor
  ON public.jazdy
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.instruktorzy AS instruktor
      WHERE instruktor.id = id_instruktora
        AND instruktor.user_id = auth.uid()
    )
  );

ALTER TABLE public.instruktorzy ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.instruktorzy TO authenticated;

DROP POLICY IF EXISTS instruktorzy_select_authenticated ON public.instruktorzy;
CREATE POLICY instruktorzy_select_authenticated
  ON public.instruktorzy
  FOR SELECT
  TO authenticated
  USING (true);

ALTER TABLE public.dyspozycje_instruktorow ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON TABLE public.dyspozycje_instruktorow TO authenticated;

DROP POLICY IF EXISTS dyspozycje_instruktorow_select_own ON public.dyspozycje_instruktorow;
CREATE POLICY dyspozycje_instruktorow_select_own
  ON public.dyspozycje_instruktorow
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.instruktorzy AS instruktor
      WHERE instruktor.id = id_instruktora
        AND instruktor.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS dyspozycje_instruktorow_insert_own ON public.dyspozycje_instruktorow;
CREATE POLICY dyspozycje_instruktorow_insert_own
  ON public.dyspozycje_instruktorow
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.instruktorzy AS instruktor
      WHERE instruktor.id = id_instruktora
        AND instruktor.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS dyspozycje_instruktorow_update_own ON public.dyspozycje_instruktorow;
CREATE POLICY dyspozycje_instruktorow_update_own
  ON public.dyspozycje_instruktorow
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.instruktorzy AS instruktor
      WHERE instruktor.id = id_instruktora
        AND instruktor.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.instruktorzy AS instruktor
      WHERE instruktor.id = id_instruktora
        AND instruktor.user_id = auth.uid()
    )
  );
