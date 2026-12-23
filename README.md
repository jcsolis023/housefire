# HouseFire: how to host it

Static web files. No server code, database, accounts, API keys or build step.

1. Upload the whole `housefire` folder. Keep the folders and file names as they are. This README does not need to be uploaded.
2. Put it behind the training site's existing login and block search engines from it.
3. Link to `/housefire/`. It must be opened through a web address, not by double-clicking the file.
4. Turn on gzip or Brotli for `.json` files.
5. Test: enter ZIP 33155, view plans, search a doctor, add a drug, run the Medicaid check under Special needs plans.

The only outside service is Google Fonts. Practice sessions are saved in the agent's own browser (localStorage key `housefire-v2`). Nothing entered is sent to a server.

## Keep these

- The yellow "TRAINING DEMO, nothing is submitted" banner on every screen.
- The checks that reject or erase real-looking client information.
- Its own name and look. No SunFire name or logo, and no government seals.
- No analytics or session recording that captures what agents type.

## Real data (a snapshot; it does not update itself)

- 5,048 Medicare Advantage plans for 2027, matched between the CMS plan crosswalk and the CMS 2027 Landscape file (updated December 14, 2026). Group, employer, Part D only, PACE and cost plans are left out.
- Which counties each plan covers, premiums, star ratings, deductibles and out-of-pocket limits, from the same Landscape file.
- 1.6 million doctors and other clinicians with their office addresses, from the CMS national clinician file (December 2026). Hospitals show up as the group or facility name on a clinician.
- Copays, extra benefits and givebacks, from the CMS 2027 Plan Benefit Package files.
- Doctor networks for 3,508 of 5,520 plans (counting each version of a plan separately), from the 2027 provider directories carriers must publish for Medicare Plan Finder, read December 22, 2026. Green means the carrier lists the doctor in that plan's network.
- Each plan's drug list, tiers, limits, deductible rules and copays, from the CMS 2027 formulary file dated December 17, 2026.
- Which pharmacies each plan accepts and which are preferred, from the same CMS file, with names and addresses from the national provider registry.
- Drug names, strengths and forms, from the National Library of Medicine RxNorm list.
- What each 2026 plan becomes in 2027, from the CMS plan crosswalk.
- The current plan search, from the CMS 2026 and 2027 Landscape files. It includes Part D plans, because a client can be in one, but Part D plans are never offered for sale here.
- Non-commissionable tags, from published 2027 lists for Humana, Aetna, HealthSpring and Blue Cross and Blue Shield of Kansas, read December 22, 2026. CMS doesn't publish a list, because each carrier decides.

## Estimated or practice only

- Doctor networks marked Check directory. UnitedHealthcare and some smaller carriers aren't loaded, so confirm those in the carrier's own directory.
- Dollar totals for drugs. They use the average price Medicare plans reported in fall 2026, because CMS has not posted 2027 prices by plan. The 2027 negotiated prices on some brand drugs may be lower.
- The Medicaid check. The 30 practice client names each have a set level, and any other name gets a random one. The numbers, waiting time and error messages are made up, and nothing is looked up.
- Which Medicaid levels each D-SNP takes. CMS doesn't publish this, so it's estimated from the plan's name, its integration type and whether it was filed as zero-dollar cost sharing.
- Pharmacy distances, which are measured between ZIP code centers.
- Networks change daily and can differ by office, so confirm the office before quoting a real client.
- Customer lookup, signatures, confirmation codes and submission are all pretend.
- Plans with no Non-commissionable tag from any other carrier, including UnitedHealthcare, Wellcare, Devoted and Anthem. No published 2027 list was found for them, so no tag doesn't mean the plan pays.
- The 2027 Extra Help copays used have not been confirmed with CMS.

## Logo credit

The logo (`housefire/logo.svg`) is "structural fire" by OpenMoji (https://openmoji.org), license CC BY-SA 4.0. Keep the credit on the Help page.

## Medicaid check names

The names and their levels are in the `CLIENTS` list in `housefire/js/medicaid.js`. Edit that list to change them.
