# Request
Write the PR description for this change.

# Source material
Diff summary:
- Moves feature-flag evaluation from the client to a new `/flags` endpoint on the API.
- Client now fetches flags once on app start and caches them for the session; falls back to cached values from the last session if the request fails, and to all-off if there's no cache.
- Removes the third-party flag SDK from the mobile bundle (about 400 KB smaller).
- Adds unit tests for the fallback logic. No UI changes.
- Flags with percentage rollouts are now bucketed server-side by user ID, so a user gets the same value across devices (previously could differ per device).
- Needs the API deploy to go out before the app release. The old SDK keys are still valid for 30 days, so older app versions keep working.

# Reader
Reviewers on the mobile and API teams.
