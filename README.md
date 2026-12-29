# Shidan V

Home, Portfolio and Socials live at `/`, `/portfolio` and `/socials`. The Works explorer stays available at `/works` and in the footer. See [CONTENT.md](CONTENT.md) for editing project records, experience, education and skills.

## CV

Home and Portfolio open a near-full-screen reader. Share `/cv` to open it directly or `/cv/download` to download `ShidanCV.pdf`. The original PDF stays unchanged. Rounded page corners are part of the viewer.

Set **CV_URL** under the Vercel project's Environment Variables. Select Production and Preview if both should use the same public file. Use a direct HTTPS PDF URL or a Google Drive file link with “Anyone with the link” set to Viewer and downloads enabled. Avoid private documents, credentials and expiring URLs.

- To update a Google Drive file, upload a new version under Manage versions, then redeploy the current Vercel deployment. The link stays the same.
- For a different link, edit CV_URL and redeploy. No Git commit is needed in either case.
- Alternatively, place `ShidanCV.pdf` at the repository root and unset CV_URL. Committing the file stores it in the public repository's history.

With no override or local file, the build uses the Drive file already linked on the previous website. The build checks the PDF signature and end marker and caps the file at 20 MB. Both routes use the same deployed copy, so visitors need no Drive sign-in. A failed fetch or invalid file stops the build before publication. A new deployment is required for changes.

## Development

Use Node 22.13 or newer with npm and Bash. On Windows, run the build from Git Bash.

```sh
npm install
npm run build
npm test
npm run dev
```

Vercel serves `dist/client`. The build runs the checks before deployment. Generated browser files and the build output stay outside version control.

## Branches

1. Commit and test work on `development`.
2. Advance `feature` to the tested commit. Repeat to group multiple features.
3. Promote the selected feature commit to `release` for final checks.
4. After checking the preview, advance `main` to that same commit. Set Vercel Production branch tracking to `main`.

For a linear history, use `git fetch origin` before each promotion, then push the source ref to the destination, for example `git push origin origin/feature:release`. A non-fast-forward rejection means there are changes to reconcile. Review them before continuing. Keep feature work off the production branch until ready.

## Contact

The contact link scrolls to the existing form. Vercel's `api/contact.js` uses Cloudflare D1 for validated submissions. Before enabling receipt, apply `drizzle/0000_contact.sql` to the intended D1 database and set `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID` and `CF_D1_TOKEN` in server settings. Scope the token to that database. No public inbox is exposed. If storage is unavailable, the visitor keeps their draft and has a LinkedIn fallback.

Email forwarding is separate. Configure `CF_EMAIL_TOKEN`, `CONTACT_FROM` and `CONTACT_TO` after verifying the sending domain and destination. Never commit tokens or private inbox settings.
