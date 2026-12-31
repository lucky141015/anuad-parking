# AnuAd Parking
A free, local-first parking desk for small bicycle stands and vehicle parking lots, independently maintained under AnuAd Agency. No account, server or paid API is required.

**Try the static website:** https://lucky141015.github.io/anuad-parking/

**Current version:** v0.2.0 — bilingual interface, full backups and safe restore.

## What it does
- Check in and check out bicycles, motorcycles, cars and other vehicles using a registration or lot tag.
- Set capacity and rates in INR. Duplicate entries and over-capacity entries are rejected.
- Search parked vehicles, calculate hourly fees, print a parking receipt and export CSV.
- Switch between English and Telugu. Language preference stays on the current device.
- Save a complete versioned JSON backup and restore after reviewing its contents and explicitly confirming the replacement.
- Warn when another tab changes records; protect unreadable stored data from accidental overwriting.

## Start
Open `index.html` in a modern browser, or serve this directory using `python3 -m http.server 8080` and open http://localhost:8080. Use one browser tab. For a real lot, test with fictional tags first and backup every day.

[User guide (English and Telugu)](USER_GUIDE.md) · [Pilot checklist](PILOT_TEST.md) · [Changes](CHANGELOG.md) · [Security](SECURITY.md)

## Developer checks
The runtime has no dependencies or build step. Node.js 22+ is recommended for developer tests.
```sh
npm test
npm install --no-audit --no-fund
npx playwright install chromium
npm run test:ui
```
The browser test starts its own temporary local server, uses fictional vehicle tags and checks desktop, mobile, backups and recovery. It requires Playwright and Chromium, not an internet connection during the test itself. The GitHub CI workflow runs the tests on pushes and pull requests.

## Limitations and privacy
The app is a single-device, single-operator tool, not a central database. Browser storage can be erased or become unavailable. JSON backups are manual and **not encrypted**; keep them securely and never publish real records. CSV exports are for reporting, not full restore. There is no authentication, multi-device synchronization, electronic payment processing or tax-invoice capability. Fees round up by each started hour (minimum one hour). Example rates are configurable. Verify local rules before recording vehicle identifiers. Do not use the app for live records until its workflow and backup restore have been tested on your actual device.
 
This is an early open-source project with no established adoption claimed. Pilot requests and genuine feedback are welcomed. See the [pilot checklist](PILOT_TEST.md) and use the repository's issue tracker for reproducible bugs.

## Contribute
Report issues with clear reproduction steps and fictional data. Pull requests that change billing, storage, localization or capacity should include tests. Never commit parking records, private backups, credentials, or personal information.

## License
MIT — see [LICENSE](LICENSE).
