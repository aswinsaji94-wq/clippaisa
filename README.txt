clippaisa — Vercel source update
=================================

This is the complete source folder for the existing views2earn Vercel project.
The public brand name is clippaisa. The existing project URL can stay the same.

Deploy to the EXISTING Vercel project:
1. Extract this ZIP.
2. Upload or connect the extracted folder as the source for the existing
   "views2earn" Vercel project. Do not upload only the public folder.
3. Keep the project's existing environment variables:
   BLOB_READ_WRITE_TOKEN and OWNER_SETUP_HASH.
4. Deploy to Production, then check /, /how-it-works, /campaigns, /workspace
   and /admin. The admin link is intentionally absent from public navigation.

If using the Vercel CLI, run from the extracted folder:
  npx vercel link --project views2earn
  npx vercel deploy --prod

The reward and campaigns shown on public pages are illustrative. Payment
collection and payout transfers remain unavailable. The existing private
Blob path for workspace records and session cookie name are preserved.

