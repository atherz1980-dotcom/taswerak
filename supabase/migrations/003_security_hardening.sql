-- Fix mutable search_path on handle_updated_at
ALTER FUNCTION public.handle_updated_at() SET search_path = public;

-- Revoke RPC execute permissions on trigger functions from public/anon/authenticated
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
