# Game Day Watchlist

Next.js serves the scoreboard and fetches ESPN on the server. Supabase Auth and the watchlist_entries table store each signed-in user's daily picks. Guests and fictional demo picks use tab storage. The project’s older public.games table belongs to the Python prototype.

## Run
Install the exact dependencies with `pnpm install --frozen-lockfile`. Copy .env.example to .env.local and fill in the project URL and publishable key. Run `pnpm dev` and open http://localhost:3000. Run `pnpm test` and `pnpm build` before release.

## Database and hosting
The SQL in supabase/schema.sql has already been applied to the MIS 325 Supabase project. On a new project, run it once. Only signed-in users can read, add, or remove their own rows. Public scoreboard browsing requires no account. Signup respects the email confirmation setting in Supabase.

For Vercel, select the Next.js preset, use this folder as the repository root, and supply both NEXT_PUBLIC variables from .env.example. The browser uses the publishable key with row-level security. Keep .env.local out of Git. Redeploy after changing build-time variables.

## Quick demo
Open the scoreboard. Switch to Demo mode and compare unranked college football with Top 25 off and on. Follow a matchup and inspect My watchlist and its related stories. Refresh and re-enable Demo mode to see the saved demo pick. Leave Demo mode, sign in, and follow a real game to save it in Supabase. Remove it to delete the row. A new local date opens a new daily list. Previously saved account entries remain in the database.
