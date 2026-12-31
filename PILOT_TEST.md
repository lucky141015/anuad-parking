# Public pilot checklist

**Status:** recruiting and testing plan only; no pilot users or testimonials are claimed.

Goal: invite at least five willing bicycle-stand or small parking-lot operators to try AnuAd Parking on their own devices. Participation is optional and free. Provide the website and user guide; do not ask them to publish live parking records.

## Test with fictional tags first

| Scenario | Expected outcome |
| --- | --- |
| Configure lot and example rates | Values persist after reload |
| Check in DEMO-001 | Occupied count increases |
| Enter duplicate DEMO-001 | Entry is rejected |
| Fill capacity | Further entry is rejected |
| Check out vehicle | Count decreases, fee and history recorded |
| Print receipt and export CSV | Correct record appears without network dependency |
| Switch English / Telugu | Labels change but records remain |
| Backup, add an extra demo record, restore the prior backup | Prior data restored after explicit confirmation |
| Invalid backup file | Existing data stays unchanged |
| Open another tab and change records | Existing tab warns and stops writes |
| Narrow mobile screen | Controls remain usable; tables scroll horizontally |

Record the date, device/browser, app version, completed scenarios, and any reproducible issue. Ask what would make the tool more useful. Get permission before naming a participant or their business. Share totals without contact details or real registration numbers. Report reproducible bugs in GitHub Issues and document fixes and releases. Do not inflate stars, commits, downloads, users, or testimonials.

## Feedback template
- Date / app version:
- Device and browser:
- Type of parking operation (optional):
- Scenarios completed:
- What worked:
- What was confusing:
- Reproducible issue and steps, using fictional data:
- Suggested improvement:
- Permission to publish an anonymized summary: yes / no
