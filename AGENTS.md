# Gift Alchemy development instructions

- Preserve the dependency-free static runtime and GitHub Pages project-subpath support. Use British English, UK dates and GBP defaults.
- Keep synthetic fixtures in tests. Never commit real profiles, backups, credentials, personal attachments or provider output containing personal data.
- Keep `index.html` at the root. Update the service-worker asset list and cache version whenever a release changes cached assets.
- Preserve stable entity and deck card IDs. Migrate older records at the storage boundary. Keep replacement imports explicit and validate them before writing.
- Keep credentials separate from portable data. Future cloud sync should use stable IDs and a storage adapter. Decide conflict handling before enabling sync.
- Keep one gift record per purchase, with a list of recipient IDs. Keep greeting cards separate from discovery cards and present records.
- Preserve manual discovery, direct navigation, offline operation and keyboard alternatives. Keep print templates isolated from app chrome and use measured A4 layouts.
- Run the Playwright suite for release changes. Update the roadmap and changelog when capabilities or limitations change.
- Use one development branch and one open pull request targeting `main`. Add follow-up changes to that branch and PR. After it merges, reuse the same branch name from current `main` for the next review. Remove superseded branch references only after verifying their work is retained.
- Apply visual and interaction changes to every instance of the same component across the app unless the user asks for a specific exception. Check with the user when the intended scope is unclear.
