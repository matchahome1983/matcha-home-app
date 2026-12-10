import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  // Only create the client in the browser
  if (typeof window === 'undefined') {
    // Return a dummy client during prerender so the build doesn’t crash
    return {
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signOut: async () => ({ error: null }),
        signInWithPassword: async () => ({ data: null, error: null }),
        signUp: async () => ({ data: null, error: null }),
      },
      from: () => ({
        select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }), maybeSingle: async () => ({ data: null, error: null }) }), in: () => ({}) }),
        insert: async () => ({ data: null, error: null }),
        update: async () => ({ data: null, error: null }),
        delete: async () => ({ data: null, error: null }),
        upsert: async () => ({ data: null, error: null }),
      }),
      channel: () => ({
        on: () => ({ subscribe: () => ({}) }),
        subscribe: () => ({}),
      }),
      removeChannel: () => {},
    } as any
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
What this does
During the Vercel build / prerender, createClient() returns a safe dummy object instead of crashing.
In the real browser, it works normally.
Steps
Replace src/lib/supabase/client.ts with the code above.
Commit and push.
The build should now succeed even if some pages still have const supabase = createClient() at the top level.
This is the one-file fix that stops the errors.

