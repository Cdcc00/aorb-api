import supabase from "#utils/supabase";

export async function getAuthUserId(token) {
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}
