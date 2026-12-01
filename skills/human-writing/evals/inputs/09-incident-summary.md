# Request
Based on the OPS-2291 ticket, can you write a very short summery of the incident for use in an email to Brackenridge Lettings as a dot point list. Key things i think should be included:

* 58 Brackenridge tenants (we can send them the list)
* share link issue, what data, containment/resolution, and analysis showing no data access
* admin account issue, what data, containment/resolution, and analysis showing no data access
* Other resolutions and/or any other relevant details

# Source material
Today is Fri 3 Jul 2026.

OPS-2291 (internal incident ticket), current description:

- **Incident window:** 14 Mar 2026 to 19 Jun 2026. A folder in our cloud file storage (Stowfold) that receives the nightly tenant-notice exports had two share links set to "anyone with the link": "notice-exports" from 14 Mar and "notice-exports-weekly" from 22 Apr. Tallowmere Data, the data-migration consultancy that built our reporting migration, created both links. Both disabled 19 Jun at about 10:40, roughly 50 minutes after discovery.
- **Discovery:** 19 Jun 2026, about 09:50, by Priya (lifecycle team). Privacy lead (Tomasz) added to the incident channel at 13:15, inside the 4-hour internal window.
- **Severity:** SEV1, set by the incident commander on 26 Jun. Final severity confirmed at the post-incident review.
- **Impact:** The export files held tenant email addresses or mobile numbers, notice subject lines (some mention rent arrears or a repair complaint) and internal IDs. Tallowmere had no data processing agreement (DPA) with us at the time. Affected tenants include 58 referred by Brackenridge Lettings, plus tenants of our direct-to-renter app. The folder auto-deletes files after 75 days, so it held nothing from before 5 Apr when we found it. Files present: 18,930, holding 212,404 rows. Final unique-tenant check is under way (OPS-2297).
- **Determination:** Pending. Preliminary risk assessment (Tomasz, reviewed by Hana) is low risk to tenants. It rests on Tallowmere's signed deletion confirmation for copies it downloaded (received 30 Jun), its signed access review (received 27 Jun) and a no-access statement that is still outstanding (OPS-2302).
- **Admin account:** A Tallowmere contractor who finished on the migration in March still had an active admin account in our tenant-messaging console. In theory it could open full tenant profiles. Disabled 20 Jun.
- **What the logs show:** Stowfold and the console both keep access logs for 21 days, so neither has anything before 29 May. From 29 May to 19 Jun every download through the share links came from Tallowmere's office network: 1,412 downloads via "notice-exports-weekly" and 2,876 via "notice-exports". In the same window the contractor account only viewed template settings, made two template edits and sent three test notices; it never opened tenant profiles, contact lists or message history. The console's audit log covers the earlier months and is still being reviewed (OPS-2305), including 68 template changes made from that account.
- **Out of scope:** a third share link on our agents folder (disabled 23 Jun); that folder holds no tenant data.
- **Actions in progress:** put a DPA in place with Tallowmere or end its access to personal data (OPS-2299); block "anyone with the link" sharing on export folders and review all admin accounts held by contractors (OPS-2300); post-incident review (OPS-2303, date TBC). Insurer notification not needed for now (Hana, 26 Jun).
- **Deadlines:** full written report to Brackenridge under DPA cl. 9.2(b) by Fri 17 Jul 2026, with the final risk assessment, so Brackenridge can make its own notification decision as data controller. Internal notification decision to be recorded before then.

From the incident Slack channel (Priya, 20 Jun): "Brackenridge signed our DPA on 1 May, so their count is every Brackenridge tenant in an export from 1 May, whenever they were referred. That's the 58."

# Reader
The operations and compliance contacts at Brackenridge Lettings, a letting agency that refers tenants to our app. They are the data controller for their tenants, we are their processor, and they will decide whether to notify their regulator and tenants. They have already had our initial notice of the incident.

# What the user actually accepted
The user didn't edit the draft directly. A follow-up question established that the client's exposure window starts on the date its agreement took effect, not at the start of the incident, and the user accepted that correction. The open evidence came in clean later in the session, but the version below reflects what was known when the email was written.

- **Who was affected:** 58 Brackenridge Lettings tenants. We can send you the list.
- **Share link issue:** From 1 May 2026 (when our DPA took effect) to 19 June 2026, a folder of nightly notice exports in our file storage could be opened by anyone with its share links. The links were created by Tallowmere Data, a data-migration consultancy we didn't have a DPA with at the time. Each export held the tenant's email address or mobile number, the notice subject line (some mention rent arrears or a repair) and internal IDs.
  - **Containment:** We disabled both links within an hour of finding the issue on 19 June. Tallowmere sent a signed confirmation on 30 June that it had deleted every copy it downloaded.
  - **Analysis:** We have found no evidence that anyone viewed or shared the data outside Tallowmere. Tallowmere gave us a signed access review, and every download in our available logs came from its office network.
- **Admin account issue:** A former Tallowmere contractor still had an active admin account in our messaging console. In principle, it could have opened a tenant's full profile.
  - **Containment:** We disabled the account on 20 June.
  - **Analysis:** The console's access logs from 29 May to 19 June show the account never opened tenant profiles, contact lists or message history. It only viewed and edited template settings and sent three test notices. The console keeps access logs for 21 days, so we're reviewing its audit log to cover the earlier weeks.
- **Other actions:**
  - We're putting a DPA in place with Tallowmere or ending its access to personal data.
  - We're blocking open share links on export folders and reviewing every contractor admin account.
  - We'll hold a post-incident review to prevent a repeat.
- **Next step:** Our preliminary risk assessment points to low risk to your tenants. We'll send the full written report under DPA cl. 9.2(b) by 17 July 2026, with the final assessment, for you to make your notification decision.

Followed by a short note to the user (not part of the email): two items aren't finished, Tallowmere's no-access statement and the audit-log review of the earlier weeks, so don't upgrade those analysis lines to a "no access" claim before they close.
