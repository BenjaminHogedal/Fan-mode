import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Keep the client unavailable when local/deployment env is not configured so the page can render its ErrorState.
export const supabase = url && publishableKey ? createClient(url, publishableKey) : null;

let anonSessionPromise = null;

export function ensureAnonSession() {
  if (!supabase) return Promise.reject(new Error('Supabase is not configured.'));
  if (anonSessionPromise) return anonSessionPromise;

  anonSessionPromise = (async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user?.id) return data.session;

    const { data: anonymous, error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) throw signInError;
    if (!anonymous.session?.user?.id) throw new Error('Supabase did not return an anonymous user session.');
    return anonymous.session;
  })().catch((error) => {
    anonSessionPromise = null;
    throw error;
  });

  return anonSessionPromise;
}
