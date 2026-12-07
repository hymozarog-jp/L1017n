-- Re-enable authenticated submission of pending requests.
-- Credit is applied separately by the existing administrator review function.
revoke all on function public.submit_madar_topup(uuid, numeric, text) from public, anon;
grant execute on function public.submit_madar_topup(uuid, numeric, text) to authenticated;
