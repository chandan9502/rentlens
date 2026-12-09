# RentLens

**Is your rent increase legal?** RentLens checks a private rent increase in England against the section 13 rules that apply from 1 May 2026 under the Renters' Rights Act 2025.

**Live:** https://chandan9502.github.io/rentlens/

![RentLens checking a sample notice: two rules fail, and it gives the earliest lawful start date](docs/check.png)

## Why

From 1 May 2026, a private landlord in England can raise an assured tenant's rent only with a section 13 notice, at most once a year, with at least two months' notice. Rent review clauses stopped having any effect. Many tenants still accept increases that do not follow these rules, often because they do not know the rules changed. RentLens turns the rules into a one-minute check, then says what the tenant can do next.

## What it checks

| Rule | Check |
|---|---|
| Section 13 only | A rent review clause, a letter or an informal agreement is flagged |
| Two months' notice | The new rent starts at least two calendar months after the tenant received the notice |
| First year | No increase takes effect within 52 weeks of the tenancy starting |
| Once a year | No increase takes effect within 52 weeks of the last one |
| Rental period | The new rent starts on the first day of a rental period (month ends handled) |

It also shows the increase in pounds and per cent, the extra cost per year, and the earliest date a correct notice could take effect. Notices received before 1 May 2026 are flagged as following the older rules.

## Design

- `site/rules.js`: the rules as pure, dependency-free functions, shared by the page and the tests.
- `site/app.js`: the form and result rendering. Everything runs in the browser; nothing is sent or stored.
- `test/rules.test.js`: 12 tests with Node's built-in test runner, including month-end clamping, weekly tenancies and boundary dates. CI runs them on Node 20 and 22.

```bash
npm test
```

## Limits

General information, not legal advice. It does not cover lodgers, social housing, regulated tenancies, Wales, Scotland or Northern Ireland, and it does not check how the notice was served or filled in.

## Sources

- [Renters' Rights Act overview for tenants (GOV.UK)](https://www.gov.uk/guidance/renters-rights-act-overview-for-tenants)
- [Rent increases guidance for landlords (GOV.UK)](https://www.gov.uk/guidance/renting-out-your-property-guidance-for-landlords-and-letting-agents/rent-increases)
- [Shelter: rent increases for private tenants](https://england.shelter.org.uk/housing_advice/private_renting/rent_increases)

MIT licence. By [Chandan Gowda](https://www.linkedin.com/in/chandangowda952).
