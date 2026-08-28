ALTER TABLE public.medications
  ADD COLUMN IF NOT EXISTS days text[] NOT NULL DEFAULT ARRAY['mon','tue','wed','thu','fri','sat','sun'],
  ADD COLUMN IF NOT EXISTS frequency_per_day integer NOT NULL DEFAULT 1;

ALTER TABLE public.dose_logs
  ADD COLUMN IF NOT EXISTS minutes_late integer;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS emergency_phone text,
  ADD COLUMN IF NOT EXISTS blood_group text,
  ADD COLUMN IF NOT EXISTS health_conditions text[],
  ADD COLUMN IF NOT EXISTS date_of_birth date;

COMMENT ON COLUMN public.medications.days IS 'Days of the week this medication should be taken (mon-sun)';
COMMENT ON COLUMN public.medications.frequency_per_day IS 'Number of times per day this medication is taken';
COMMENT ON COLUMN public.dose_logs.minutes_late IS 'Minutes late when taken; 0 or null means on time, positive means late';
