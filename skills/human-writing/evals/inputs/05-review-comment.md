# Request
Write a code review comment on this PR. The change works but I think the retry logic is in the wrong place. Keep it friendly, they're a newer engineer.

# Source material
PR: "Retry failed referral webhook deliveries". The author added a `for` loop with 3 retries and a fixed 2s sleep inside `sendReferralWebhook()`, which is called from the HTTP request handler that receives the referral form submission. Our queue worker (`webhookQueue`) already supports retries with exponential backoff and is used for the other two webhook types. Retrying inline means the form submission can hang for 6+ seconds and the user may resubmit, creating duplicates. Tests in the PR are good and cover the happy path and a failure.

# Reader
The PR author, a junior engineer three months into the team.
