# AnuAd Parking
A free, local-first parking desk for small bicycle stands and vehicle parking lots, maintained as an independent project under AnuAd Agency.

## Features
- Check-in by registration or bicycle tag, with duplicate and capacity checks
- Bicycle, motorcycle, car and other hourly rates in INR
- Search currently parked vehicles; check out and record calculated fees
- Printable parking receipts, daily totals and CSV export of active and historical records
- Single-device browser storage; no account, backend, external API or payment gateway

## Run
Open `index.html` in a modern browser, or serve this directory with `python3 -m http.server 8080` and open localhost:8080. Hosting as a static site is supported. No JavaScript dependencies or build step.

## Tests
Requires Node.js 18+ for the included unit tests: `node --test parking.test.cjs`.

## Current limitations
This is an initial v0.1.0 release with no established adoption yet. Browser storage is device/browser-specific and can be lost if cleared; export records regularly. It is intended for one operator on one browser tab, has no automatic backups, authentication, multi-device sync, payment processing or tax compliance. Default rates and capacity are examples and configurable; billing rounds up each started hour (minimum one hour). Operators must comply with local privacy rules before storing vehicle registration information. Never commit live parking records, credentials, or personal information.

## Contributing
Open an issue describing a reproducible problem or proposal. Submit focused pull requests with tests for changes to billing or capacity rules. Please use synthetic vehicle tags in test fixtures. Planned work includes optional backups, Telugu localization, and accessibility testing.

## License
MIT. See LICENSE.
