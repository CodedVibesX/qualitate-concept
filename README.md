# Qualitate website study

This is an independent private design study. It has no affiliation with Qualitate. The working sample uses invented interviews and is not Qualitate’s product.

## Start the preview

Open a terminal in `qualitate-site-v2`. With Node.js installed, run `node server.cjs`. No external packages are required. If the preview is already running, go straight to [the homepage](http://127.0.0.1:4644/) or [the working sample](http://127.0.0.1:4644/#/demo).

To choose another port in PowerShell, run `$env:PORT = '4650'` before starting the server. Use the local address it prints. The server accepts only `127.0.0.1` or `localhost` with the chosen port. Press Ctrl+C in the terminal to stop your own server.

## Two minute walkthrough

1. On the homepage, **Your research question** offers four choices. **Will customers renew?**, **What would buyers pay for?**, **Why do buyers switch?** and **Where is spending going?** Choose **Will customers renew?** The card shows the top three reasons. Shift coverage leads with 49 of 106 interviews (46%).
2. Choose **Try the live demo**. In **Research Agent**, change **All roles** to **Scheduling leads**. Shift coverage now leads with 29 of 39 interviews (74%).
3. Open **AI Interviews**. Select **Shift coverage** in the full chart. Under **Supports the finding**, open **More from this interview** on the first interview. This person values coverage but has put renewal on hold.
4. Read **Interviews that point the other way** lower in the panel. Press Escape and select **Points the other way** to see just those 3 of 39 interviews (8%). Press Escape to close the panel.
5. Choose **Clear filters** so both weeks have enough interviews. Open **Continuous Monitoring**. Under **What changed?**, select **Advance one week** twice. Payroll sync rises from 7 of 21 interviews (33%) to 14 of 22 interviews (64%). The change is 30 points because the sample compares shares before rounding.
6. Select **Alert Payroll sync · up** to inspect the new interviews. Press Escape. Open **Report** and check the table for all 149 interviews. **Save a copy** downloads `sample-study-report.txt`.
7. Choose **Plan your own study** at the end of the report. The planner carries over your question and audience. **Back to the report** returns you to the same place.

The tabs share your choices. The three short examples below the dashboard have fixed studies and still previews. **Play** and **Pause** control each example. Choose **Pause motion** to use **Next frame** one step at a time. **Resume motion** restores playback controls.

## Four checks on the renewal study

Start each check with **Reset** and open **Research Agent**.

* **Small group**. Choose **Home care** and **Under 100 employees**. Three interviews match. Counts appear without percentages.
* **No interviews match**. Choose **Home care** and **500 or more employees**. **Clear filters** restores the full audience.
* **A missing week**. Choose **Hospitality**, open **Continuous Monitoring** and select **Advance one week** once. Oct 12 to Oct 18, 2026 has no interviews. The page says **Nothing to compare this week**.
* **Different priorities**. Switch from **Scheduling leads** to **Payroll managers**. The leading reason changes from Shift coverage to Payroll sync, cited in 26 of 36 interviews (72%).

## Check the numbers

Run `node --test "test/*.test.mjs"` in the same folder. Run `node tools/replay.mjs summary` to check the opening finding. Look for this line.

`"text": "49 of 106 interviews (46%) cite shift coverage as a reason to renew.",`

## What carries over

Version 1’s planner, simulated request, offer comparison, customer stories, news and reports remain available. The team directory, careers and separate customer and expert logins are also available.

## Limits

Invented interviews cannot establish market demand or predict real results. The sample sends nothing and keeps choices and drafts in memory until reload. Downloads are yours to keep. ↗ opens another site in a new tab.

Logos, photos, artwork, interface images and source materials belong to their owners. Obtain permission or replace them before public use. See [Sources](SOURCES.md).
