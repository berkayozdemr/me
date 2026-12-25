/* Where likes and comments are kept: a Supabase project (see supabase/setup.sql).
   Both values are public by design: the key only lets visitors call the checked functions
   in setup.sql. Leave supabaseKey empty to keep likes and comments in the visitor's own
   browser instead (nothing is shared). */
window.REELS_CONFIG = {
  supabaseUrl: 'https://apgovzzbitubvtsnhqhw.supabase.co',
  supabaseKey: 'sb_publishable_IDaC8H43O-Br9UALyVOWDg_QhrphwBV',
  /* The Follow button's service (the Cloudflare Worker in follow/, see "Follow by email" in
     the README). Leave it empty and the page has no Follow button. */
  followUrl: 'https://follow.berkayoezdemir.com'
};
