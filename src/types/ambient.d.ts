// Remote ES modules loaded at runtime with a dynamic import (see CheckoutSuccess.tsx).
declare module "https://esm.sh/*";

// Edge Function helpers under supabase/functions are imported by tests and run on Deno.
// Only the part of Deno they use is declared here; it does not exist in the browser.
declare const Deno: { env: { get(key: string): string | undefined } };
