# Game Day Watchlist

Sports fans deciding what to watch tonight need a daily schedule across leagues and a short list of games they care about. The first screen shows today's games in the visitor's local time. The app covers NFL, NBA, NHL, FBS football, and men's and women's Division I basketball.

## Use cases and data flow

1. Browse today's schedule. A Next.js server route on Vercel requests ESPN scoreboards, selects games on the visitor's local date, and supplies teams, status, start time, scores, and college ranks. A failed feed shows a warning. Demo games are labeled.
2. Narrow the schedule. Filter by league or Top 25. Sort by kickoff or the highest-ranked team. Both opponents remain visible.
3. Follow a matchup. A guest can keep a daily watchlist in the current browser tab. A signed-in user can add or remove games from their private Supabase watchlist. Saved entries include the matchup so the list is still readable when the feed is unavailable. The watchlist opens on the current local date.
4. Read related news. Match ESPN team tags to followed teams in the same league and link to the original articles.

## Build and demonstrate

- Start with public browsing and clearly marked demo data.
- Add Supabase email/password authentication and a table with user-specific access policies. Configure the project URL and publishable key locally and on Vercel.
- Test a ranked matchup, an unranked football game, a failed feed, and saving, reloading and removing a pick. Check on a phone-sized screen.
- Keep the new code in Git. Publish the reviewed repository and deploy it on Vercel. Submit the app link, updated plan, and demonstration video described in the rubric. If demonstrating account features, provide a dedicated class test account privately.
