# Live portal map

Inventory of every page in the Solar Suite 360 portal. It is mapped on the **UAT facelift site** (uat-facelift.solartopps.com), which mirrors the live portal (portal.solartopps.com). The user signs in as each role, and Claude reads each page without saving or submitting anything.

For each page, record:

- **Route:** the live URL path, and the route it gets in this app
- **Purpose:** who uses it and why
- **Layout:** regions and order
- **Data:** table columns, or form fields with type, required flag and options
- **Filters, tabs and search**
- **Actions:** buttons and menus, and what each one does
- **States:** empty, loading, error, and status variants
- **Status:** mapped / designed in Figma / built

Never paste real customer data here. Describe the shape, e.g. "phone, US format". Product, lender, utility and roof-type option lists are business catalog data, not customer data, and are listed as-is.

## Sections

| Section   | Live path                                                                     | App route    | Status (Dealer)                                                                      |
| --------- | ----------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------ |
| Login     | `/login`                                                                      | `/login`     | Fields known; placeholder built                                                      |
| Dashboard | `/`                                                                           | `/dashboard` | Mapped; built                                                                        |
| Chat      | separate app on a `-chat` subdomain, opened from the top-bar chat icon        | `/chat`      | Not in the Dealer sidebar. See Chat below                                            |
| Requests  | opened from the account page ("Design Request")                               | `/requests`  | Not in live's Dealer sidebar. Redesign: a dealer's own list, under Proposals         |
| Orders    | `/salesOrdersList`                                                            | `/orders`    | Mapped; built                                                                        |
| Accounts  | `/manageAccounts`, `/accountSetup/:acct/site/:site/lead`                      | `/accounts`  | Built: list, account page with its nine tabs as a second menu on the left, and forms |
| Sites     | `/siteList`                                                                   | `/sites`     | Mapped; built                                                                        |
| Proposals | `/proposalList`, `/manageSalesProposal/account/:acct/site/:site/proposal/:id` | `/proposals` | Mapped; built                                                                        |
| Sales     | `/commissionList`                                                             | `/sales`     | Mapped; built                                                                        |
| Reports   | `/reports`                                                                    | `/reports`   | Mapped; built                                                                        |
| Resources | `/resources`                                                                  | `/resources` | Mapped; built                                                                        |
| Users     | `/users`                                                                      | `/users`     | Built: list, Add User and Edit User                                                  |
| Settings  | `/salesSettings` (profile menu)                                               | `/settings`  | Built: five tabs, Add Role and Add User                                              |

## Roles

| Role                   | Sidebar sections                                                                               | Mapped                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Dealer                 | Dashboard, Accounts, Sites, Proposals, Orders, Sales, Reports, Resources, Users                | 2026-12-21                                |
| Dealer Manager         | ?                                                                                              | Not yet                                   |
| EC (Energy Consultant) | ?                                                                                              | Not yet                                   |
| DRM                    | Dashboard, Chat, Accounts, Sites, Proposals, Orders, Sales, Reports, Resources, Users          | 2026-12-23, signed in. See **DRM**        |
| Order Processor (OP)   | ?                                                                                              | Not yet                                   |
| OP Admin               | Dashboard, Chat, Request, Orders, Accounts, Sites, Proposals, Sales, Reports, Resources, Users | 2026-12-23. See **Order Processor Admin** |

Each role's sidebar and permissions come from a role definition (see **Add / Edit User → Config Settings**). The profile menu (picture, far top right) shows the person's name and email, then Settings, Support, Software Update and Sign Out. Support opens the Support panel (see **Support**; an earlier look at the site noted a window asking for an Office 365 email and password instead, which live's code has as a separate mail settings window); Software Update opens the release notes in a window titled "Software Updates". The top bar also has Chat and Support icons. Below about 1000px wide the sidebar becomes a slide-out drawer.

## Forms inventory

Every form found so far. Priority is set with the user after all roles are mapped.

| Form                             | Where                                                       | Roles  | Type                 | Status                                                        |
| -------------------------------- | ----------------------------------------------------------- | ------ | -------------------- | ------------------------------------------------------------- |
| Add New Account                  | Dashboard / Accounts → "Add Account"                        | Dealer | Dialog, 2 steps      | **Built**                                                     |
| Project Details (site / lead)    | Account → site                                              | Dealer | Page, 8 tabs         | **Built**                                                     |
| Utility Usage (monthly detail)   | Project Details → Current Usage "Detail"                    | Dealer | Dialog, 12-row table | **Built** in Edit details, except Import, Export and template |
| Add New Site                     | Account → "Add Site"; Add Account → "Add Site"              | Dealer | Dialog               | **Built**                                                     |
| Design Request                   | Account header → "Design Request"                           | Dealer | Dialog               | **Built** (Figma: fire 8:268)                                 |
| Site Survey Request              | Account header → "Survey Request"                           | Dealer | Dialog               | **Built**                                                     |
| Proposal builder                 | Proposal page; Account → "Add Proposal" (`/proposal/new`)   | Dealer | Page, 13 parts       | **Built**, new and saved                                      |
| Order Checklist                  | Proposal page, bottom                                       | Dealer | Inline form          | **Built**                                                     |
| Upload File(s)                   | Proposal → "Upload Documents"; Account → Files → "Add File" | Dealer | Dialog               | **Built** in both places                                      |
| Add Note                         | Account → Notes → "Add Note"                                | Dealer | Dialog               | **Built**                                                     |
| Add Contact                      | Account → Contacts → "Add Contact"                          | Dealer | Dialog               | **Built**                                                     |
| Add Referral                     | Account → Referrals → "Add Referral"                        | Dealer | Dialog               | **Built**                                                     |
| Add / Edit User                  | Users → "Add User"                                          | Dealer | Dialog, 3 tabs       | Built                                                         |
| Settings: Dealer Information     | Profile menu → Settings                                     | Dealer | Page, 6 parts        | Built                                                         |
| Settings: System (user defaults) | Settings → System                                           | Dealer | Page                 | Built                                                         |
| Settings: Proposals (branding)   | Settings → Proposals                                        | Dealer | Page                 | Built                                                         |
| Settings: Roles                  | Settings → Roles → "Add Role"                               | Dealer | List + form          | List and Add Role built; editing is still to come             |
| Confirm Changes                  | Any page with unsaved edits, on leaving                     | all    | Dialog               | Mapped                                                        |
| STF Credit Check                 | Account header → "STF Credit Check"                         | Dealer | ?                    | **Skipped on purpose:** may start a real credit check         |
| Design (proposal page)           | Proposal page → "Design"                                    | Dealer | Separate app         | Opens Design Studio (`/dstudio/`); out of scope               |

## Login (`/login`)

- **Tabs:** Login, Register for Account
- **Login fields:** Email (text), Password (password, with a show/hide toggle), Remember Me (checkbox)
- **Actions:** Sign In (submit), Forgot password? (link to `/forgotpassword`)
- **Branding:** the "SOLAR SUITE 360" wordmark above a centered card

## Register for Account (`/login`, second tab)

Read on UAT on 2026-12-22. **Submit was not pressed**, so what follows it, and the form's error messages, are unknown.

- **Business Information:** Company Name\*, DBA Name (max 50), Address Line 1\*, Address Line 2 (max 10), City\* (max 30), State\* (select: 50 states and D.C.), Zip\* (max 10), EIN\* (max 30), Registration State\* (select: same list), Business Website (max 100), How did you hear about us? (select: Account Manager, Internet, Other, Referral, Social Media)
- **Contact Information:** First Name\* (max 50), Last Name\* (max 30), Email\*, Phone\* (max 14), Comments (max 250, with a counter)
- **Disclaimer:** a paragraph of legal text (true information, consent to contact, consent to background and credit inquiries, release of liability, network rules), then agreement to the Terms and Conditions and Privacy Policy (both linked)
- **Actions:** reCAPTCHA, Previous, Submit (disabled at first)

## Forgot password (`/forgotpassword`)

- **Title:** "Forgot Your Password?", with a line asking for the email address on the account
- **Fields:** Email (text)
- **Actions:** Back, Next (both buttons). **Next was not pressed**, since it may send a real email, so the later steps are unknown.

## Dashboard (`/`)

- **Top:** search box, "Add Account" button.
- **Stat cards (each one filters the table):** Documents Not Sent, Orders Ready To Submit, Order Submitted Requires Attention, Proposals Must Be Manually Accepted, Sales Commissions (last 30 days, currency). The selected card is filled dark.
- **Hint line** under the cards explains the selected card, e.g. "Either the Installation Agreement or Utility Packet has not been sent for an Accepted Proposal."
- **Table:** Account Rep (filter), Account Name (sort), Accepted (date, sort), Agreement (filter), Utility Packet (filter), row menu (⋯). Rows link to the proposal page.

## Lists

All lists share a search box, a "Clear All" filter reset, column filters (funnel icon) and sorts, row checkboxes, a row menu (⋯), and a page-size select with "Showing 1 to N of N entries". The title shows the count, e.g. "Accounts (n)".

On Accounts, "Clear All" empties the search and column filters, undoes sorting, sets the status back to Active and unchecks every row. It shows once there is a search, a column filter (other than status) or a sort. Read from the site's code on 2026-12-28; the other lists seen there reset the same way.

| List      | Path               | Columns                                                                                                                           | Extras                                                                                                                                                                                                                          |
| --------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accounts  | `/manageAccounts`  | Account #, Name, Phone, Account Rep, Source, Sites, Last Modified, Status                                                         | "Add Account"                                                                                                                                                                                                                   |
| Sites     | `/siteList`        | Site #, Name, Address, Site Status, Account Rep, Type, Last Modified                                                              |                                                                                                                                                                                                                                 |
| Proposals | `/proposalList`    | Proposal #, Account Rep, Type, Status, Proposal Name, Design Status, Agreement, Utility Packet, Order Status, Last Modified, Name | Select filter, date range                                                                                                                                                                                                       |
| Orders    | `/salesOrdersList` | Account Rep, Name, Proposal #, Accepted, Agreement, Utility Packet, Order Status                                                  | Tabs: Pending Submission (n), Submitted (n). Submitted has its own columns (Agreement #, Account Rep, Name, Submitted, Order Status, Document Status, Engineering Status) and filters (Order, Document, Engineering, Submitted) |
| Sales     | `/commissionList`  | Agreement #, Account Rep, Name, Net Commission, Paid, Pending, Commission Status                                                  | Tabs: Summary (n), Entries (n); date range; select                                                                                                                                                                              |
| Resources | `/resources`       | Title, File Format, Upload Date                                                                                                   | Tabs: Library, Software Updates; type select                                                                                                                                                                                    |
| Users     | `/users`           | Name, Email, Phone, Role, Modified, Status                                                                                        | "Add User"; select: All, Active (first), Deactive, Locked                                                                                                                                                                       |

### List actions (⋯ button above each table)

Read on UAT as a Dealer on 2026-12-22, from the menus and the site's own code. Nothing was submitted.

| List      | Nothing checked                                                      | Something checked                                                    |
| --------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Accounts  | Activate (off), Deactivate (off), Transfer, Download, Manage Columns | All five on                                                          |
| Sites     | Download, Manage Columns, Update Site Status, Delete                 | Same                                                                 |
| Proposals | Download, Manage Column, Hide, Show, Cancel (off)                    | Same for the one row tried                                           |
| Orders    | Download, Manage Column, Cancel (off)                                | Cancel on                                                            |
| Sales     | Download, Manage Columns                                             | No checkboxes seen                                                   |
| Resources | No menu                                                              | No checkboxes                                                        |
| Users     | Download, Manage Columns                                             | Update Markup, Activate, Deactivate, Lock, Unlock, Transfer Accounts |

Clicking a user opens View / Edit User. Each user's row also has its own ⋯ menu: Modify Config Settings, Activate or Deactivate, Lock or Unlock, Transfer Accounts, Reset Password.

Resources has two icons at the end of each row instead: view and download. Documents (DOCX) and spreadsheets (CSV) can't be viewed, and videos and links can't be downloaded. Clicking the row does the same as its view icon, or downloads a file that can't be viewed.

How the Accounts actions work:

- **Activate:** window "Activate Account(s)", "Are you sure you want to activate the selected account(s)?", Cancel / Activate.
- **Deactivate:** the same with "deactivate", plus a Notes box (optional, 250 characters, counter). Closing either window unchecks every row.
- **Transfer:** with nothing checked, warns "Please select atleast one record". Otherwise a window "Select a User to Transfer Account(s) To": "Search User" box, then a list with one choice (Name, Role, Status), Cancel / Transfer. Nobody picked: "Please select user". Afterwards a second window, "Account(s) Transferred", with only a close button. Cancel unchecks every row. Shown to Dealers only.
- **Download:** saves `Accounts.csv` straight away. The checked rows are not sent, so they appear to make no difference. Not tried, because the file holds real customers.
- **Manage Columns:** side panel listing every column with a drag handle, a checkbox, and a snowflake to freeze or unfreeze it; Cancel / Apply. Saved to the user's account. Columns: Account #, Name, Email, Phone (these four frozen), Account Rep, Company, Title, Source, Sites, Proposals, Orders, Role, Referral Name, Created On, Last Modified, Status.

**Sites, read from the site's code on 2026-12-28:** both act on the checked rows. "Site Status" has Status (select, filled in when one site is checked), Date (today, read only) and Notes (500); Cancel, Update. "Delete Site(s)?" asks once, says it can't be undone, and has Cancel, Delete. The list's own warning doesn't mention proposals; the account page's says deleting a site deletes "all the Proposal and Site-related data".

**Proposals, read from the site's code on 2026-12-28:** each row's menu has Hide, or Show once it's hidden, without a question first. It isn't there for accepted proposals. The status filter is All, Active, Expired, Canceled, Hidden. Hide and Show above the table do the same to the checked rows.

**Sales, read from the site's code on 2026-12-28:** Summary has three filters: Commission (status), Order (status) and Submitted (dates). Each status shows how many rows have it. Entries has Payment Type and Entry Date. Each entry is a Due, Advance, Back Charge or Adjustment, applied to M1 or M2, in the category Markup or COS, and paid by ACH or Check (a back charge: Account or Invoice; an adjustment: none, and it can be below zero). Only Due and Advance count as paid. Its columns: Agreement #, Account Rep, Name, Payment Type, Amount, Applied to, Entry Date; off at first: Payment Method, Category, Notes, Dealer. Order Status is a column in Manage Columns, off at first. Built, but without the counts. Our dates on Summary go by the approved date, not the submitted date.

## Reports (`/reports`)

- **Header:** "Generate Sales Report", Monthly / Annually toggle, date inputs, Print, ⋯ menu.
- **Filters:** Energy Consultant (default All), Month and Year; Annually has no Month.
- **Details table (Monthly):** Project Details (name, address, number), Site Company Name, Energy Consultant, Approved On, kW, Gross Sale, Plan Type, Markup, COS, Discount, Back Charge, Net Commission, Paid, Pending. Then a Total row and, for Dealers, a Monthly Bonus row whose info icon opens the bonus tiers. Amounts are whole dollars; kW has two decimals.
- **Report Summary table (Annually):** one row per month: Month, kW, Gross Sale, Markup, COS, Discount, Back Charge, Net Commission, Monthly Bonus, Paid, Pending, and a Total row. Clicking a month opens its monthly report. No search box.
- **⋯ menu:** Manage Columns, Export To Excel.

## Add New Account (dialog)

| Field                      | Type                        | Req | Options / notes                                                                                                                                                                                            |
| -------------------------- | --------------------------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Legal Name                 | text                        | yes | placeholder "Enter Full Legal Name"                                                                                                                                                                        |
| Email                      | text                        | yes | placeholder "Enter Primary Email Address"; max 49; ⊕ adds CC, then BCC (each takes several emails, max 250)                                                                                                |
| Phone                      | type select + masked number | no  | type: Cell, Cell 2, Cell 3, Home, Work; mask `--- --- ----`; "SMS Opt-In" checkbox; ☆ marks primary; typing a number turns on SMS Opt-In and ☆ by itself; ⊕ adds another phone                             |
| Source                     | select                      | no  | Canvassing, Event, Office, Referral, Self-generated (default), SunPower, Website. Referral adds a search box, "Search from existing / add new" (max 30), with an "Add" link; what Add opens was not tested |
| Role                       | select                      | no  | Agent, Homeowner (default)                                                                                                                                                                                 |
| This is a business account | checkbox                    | no  | Adds Company (max 50) and Title (Co-Owner, Manager, Owner)                                                                                                                                                 |

**Buttons:** Cancel, Add Site Later, Add Site (primary; continues to the site form).

## Account → Project Details (`/accountSetup/:acct/site/:site/lead`)

- **Header:** "Account Info" with a status chip (e.g. Active). Buttons: Add Site, Add Proposal, Design Request, Survey Request, STF Credit Check.
- **Tabs:** Details, Proposals, Orders, Files, Notes, Activity Log, Contacts, Referrals (see **Account page (full)**). In the prototype they are the account's own menu, on the left.
- **Sites table:** Site #, Type, Address.

**Site Address**

| Field             | Type     | Req | Notes                                             |
| ----------------- | -------- | --- | ------------------------------------------------- |
| Site Name         | textarea | no  | e.g. "Residential"; placeholder "Enter Site Name" |
| Site Company Name | text     | yes | commercial sites only; up to 60 characters        |
| Address           | text     | yes |                                                   |
| City              | text     | yes |                                                   |
| State             | select   | yes | 50 states + DC                                    |
| Zip               | text     | yes |                                                   |
| County            | text     | no  |                                                   |
| Unit #            | text     | no  |                                                   |
| AHJ               | select   | no  | options depend on the address; "Auto" button      |

**Utility**

| Field              | Type                             | Req | Notes                                                             |
| ------------------ | -------------------------------- | --- | ----------------------------------------------------------------- |
| Utility            | select                           | yes | depends on the address; "Auto Select" button                      |
| Rate Plan          | select                           | yes | depends on the utility, e.g. "TOU 4-7pm (R-TOU-E)", "Fixed (R-1)" |
| Current Usage      | radio: Monthly / Annual / Detail | no  | "Auto Calculate" button; the choice changes which inputs show     |
| Energy Bill        | currency                         | no  |                                                                   |
| Usage (kWh)        | number                           | no  |                                                                   |
| Desired Offset (%) | number                           | no  |                                                                   |
| Demand kW          | number                           | no  |                                                                   |
| Account #          | text                             | no  | utility account                                                   |
| Meter #            | text                             | no  |                                                                   |

**MSP + Install Type**

| Field          | Type   | Req | Options                                                                                                                                                                                                                                                      |
| -------------- | ------ | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Service Rating | select | yes | 100, 125, 150, 200, 400, 600, 800 AMP                                                                                                                                                                                                                        |
| Main Breaker   | select | no  | depends on service rating                                                                                                                                                                                                                                    |
| Busbar Rating  | select | no  | depends on service rating, e.g. 200, 225 AMP                                                                                                                                                                                                                 |
| Install Type   | select | no  | Asphalt Shingles, Concrete Tile, Flat Roof, Rolled Roofing, Ballast Mount, Corrugated Metal, Existing, Silicone Coated, Spanish/Clay Tile Roof, Standing Seam Metal, Above Ground, Ground Mount, On Ground, Solar Structure by Owner, Solar Structure Single |

**HOA Details:** "Is there an HOA?" Yes / No; Yes adds Community Name (searchable select).

**Installation Agreement** and **Utility Packet Agreement:** each a table of Authorized Signee (select from the account's contacts), Email, Title, plus an "Auto Send Document" checkbox.

- **Info note** (the ⓘ beside each heading, "Auto Send Documents Info"): the Installation Agreement takes at most 2 signees, one of them the primary contact; once a second is added, no more until it's removed. The Utility Packet takes 1 signee, the utility account holder: the primary contact by default, replaceable by another contact. With Auto Send Document checked, the documents go to the signees once the customer accepts the proposal, and the proposal locks: only the contact details or signees can change without copying it, and then the documents are sent again. Unchecked, the consultant accepts the proposal and sends the documents by hand.
- **Search box** over each table: "Search from existing or add new additional contact".
- **Upload Utility Information** (link over the Utility card) opens "Upload Utility Bill(s)": a drop zone taking CSV, DOC, DOCX, JPG, PDF, PNG, PPT, PPTX, XLS, XLSX up to 200 MB, with Cancel and Save.

## Proposal builder (`/manageSalesProposal/account/:acct/site/:site/proposal/:id`)

One long page, top to bottom:

1. **Account Info** summary: name (primary), phone, email, address, utility, site #, status, proposal name. Three stat tiles: Usage (kWh), Production (kWh), Offset (%). Equipment summary (panel × qty, inverter, battery, adders). "Design" button with a status (e.g. Draft).
2. **1. System:** Add-On / Service toggles; recommended panel qty and kW; "Auto Inv. Selection"; "Hide Cost". Fields: Panel Mfr.\* (select), Panel Model\* (select), Inverter Mfr.\* (select), Inverter Model (select). Array table: Array, Description (Assembly), Install Type, Azimuth, Pitch, Qty, kW(DC), kWh, Net Cost; subtotal row; "Row" / "Edit Row".
3. **2. Battery:** table #, Description, Mfr., Qty, Unit Cost, Net Cost; "Add / Modify".
4. **3. Adders:** table #, Description, UOM, Qty, Unit Cost, Net Cost; "Add / Modify".
5. **4. Main Service:** Power Output (AMP); table #, Description, Type, Qty, Unit Cost, Net Cost; "Add / Modify".
6. **Tabs 5–10:** Commission, Allowances, Down Pmt, Disc, Rebate, Extra. The Commission tab has Description, Amount, Commission (Per Watt or Lump Sum) and Show columns, with Base Cost, Extra Cost, Base PPW and System PPW.
7. **Display in Proposal:** checkboxes PPW, Payment, Cash Flow, STF Buyout, Mfr. Details, Proposal Name.
8. **11. Equipment Warranty / 12. Installer Warranty:** table Description, Type, Years, Net Cost (Panel, Battery, Inverter).
9. **13. Notes:** "Add Notes" (internal).
10. **Plans:** "Generate Plans" (only Plan A includes credit checks), "View Plans". Plan card: plan letter, lender, plan code, "View Proposal", "Actions". Summary rows: Status, Credit, System Cost, Promotional Discount, System Gross Cost, Price Per Watt, kWh Cost, Initial Investment, Amount Financed, Monthly Payment, Monthly Payment (ITC Unpaid), Term (Months), APR (%), All Incentives, Rebate, Allowance, Commission (masked), Special Disc, System Net Cost.
11. **Status strip:** Installation Agreement (Not Sent… + Preview), Utility Packet (Not Sent… + Preview), Order Checklist (Not Complete…), Order Submission (Not Ready…). Buttons: Cancel Proposal, Submit Order.
12. **Order Documents:** "Upload Documents".
13. **Order Checklist** (yes / no questions) with a Notes field and "Save Checklist":
    1. Property Verification: A. Has the homeowner purchased the home within the last 3 months?
    2. Utility Bill: A. Is there a bill where I. the property address matches the site address, II. the entire utility account number is visible, III. the name matches at least one name on the utility packet (if applicable)?
    3. Document Verification: A. Financing Company: I. pre-qualified or approved? B. Utility Packet: I. utility account holder named? II. signed? C. Installation Agreement: I. legal name of the financially responsible owner used? II. signed?

**Seen signed in on the live portal, 2026-12-23 (read only):** the page is one column of cards, except three rows. The top row has Account Info, a card with the three figures and the equipment, and the design's picture with its status and tools (Design, Download and more). The price tabs share a row with the warranty tabs. Under Notes come the plans; once accepted, the plan, the status strip with Order Documents under it, and the Order Checklist sit side by side. A proposal without panels has no System card, and the numbers in the titles move up. Rebate can be missing from the tabs. Extra lists Permit Fees and Design Fees. Installer Warranty covers Roof Penetration, Workmanship and Racking. Arrays and items have a total row.

**Options on the cards, seen the same day on a Created battery add-on (nothing was clicked):** Account Info has a text box for the proposal name. Battery, Adders and Main Service have an "Edit Row" icon, a quantity box and a remove button on each row, and "Add / Modify". The Commission tab, Display in Proposal and Installer Warranty can be filled in on the card; Notes has "Add Notes". Each plan has two lists (lender and plan), "View Proposal" (off), "Actions", and a remove button on B, C and D only. "Generate Plans" is above them. The same buttons for System were not seen, as that proposal had no panels.

**The price tabs, seen 2026-12-30 on a Created proposal (opened and pointed at only):** Commission's info icons say that Extra Cost comes from the Extra tab, that System PPW is Base PPW plus Commission Per Watt, and that Per Watt works out the commission "and vice versa", so Per Watt and Lump Sum are one commission. The tab also has a total of the allowances. An allowance has a type, its most ("Max $…") with an info icon, an amount, and add and delete. Down Pmt is one amount. Disc has three buttons: Apply Energy Consultant Discount, Apply Dealer Discount and Request Price Adjustment. Extra is only to read.

**Warranties, read 2026-12-30 from what a proposal's page loads (nothing was changed):** each piece of equipment has its own list of standard and extended warranties. Panels and inverters on the proposal checked had only the manufacturer's (25 and 10 years); batteries also had Extended Parts & Labor (25 years, one price for each battery line). The installer's differ by site. Residential: Roof standard 5, extended 10, 20 or 25; Workmanship standard 10, extended 25; Racking 25. Commercial: Roof standard 2, no extended; Workmanship standard 10, extended 25; Racking 25. Add-On and Service have Workmanship of 2 years, or for a residential Add-On 10 extended. An extended installer warranty costs its price for each kW of the system, to the dollar. Picking a type starts on its first number of years. Base Cost has the warranties in it. The prototype uses the residential solar years for every proposal.

**Icons on an array, seen 2026-12-30 (pointed at only):** a small panel with a P says "Orientation: Portrait"; the calculator; an info icon with a line about the assembly (its panel and inverter, that this one needs a certain battery picked too, and its max DC input in kW); copy; remove.

**Calculators, seen 2026-12-30 on a test proposal (nothing was saved in them):** the calculator on an array opens "Calculate System Loss": Soiling 2, Shading 3, Snow 0, Mismatch 2, Wiring 2, Connections 0.50, Light Induced Degradation 1.50, Nameplate Rating 1, Age 0, Availability 3, for Estimated System Losses of 14.08%, with Reset and Save. The one beside Main Service's Power Output opens "Backfeed Breaker (AMP)": Service Rating, Main Breaker Rating, Panel Bus Rating, then Max Backfeed and Power Output (Nearest Back Feed Breaker), with Cancel and Save. Power Output was orange with a warning with no main service item, and green once a supply side tap was added (Max Backfeed then 200). Items have an info icon with a line about them. Equipment Warranty has a row and a type list for each piece: Panel and Inverter offer only Manufacturer Warranty; each battery (one row per battery item) also offers Extended Parts & Labor. Its years and price were not seen.

**Equipment on offer, read 2026-12-30 in the Add / Modify windows (closed with Cancel; prices not copied):** each window has Search, Show All Info, and a row for each item with a check box, quantity, unit cost, net cost and an info icon. Adders and Main Service can also switch between one list and their groups side by side.

- **Battery** (Mfr.): Enphase 5P Battery, Enphase IQBattery 10C, Enphase IQBattery 10CS, Franklin aPower 2 (AC), Franklin aPower S (DC), Tesla Powerwall-3, Tesla Powerwall-3 Expansion.
- **Adders** (UOM: EA, FT or KW), 50 in five groups:
  - _A. Battery:_ Backup Load Panel, Battery Add-on (Existing Solar), Battery Install in Garage, Enphase IQ Gateway (Meter Collar), Franklin aGate Controller Upgrade, Move Circuit - Sub Panel Max 12 Single, Tesla Backup Gateway Upgrade, Tesla Inverter W/SC.
  - _B. Installation:_ 100A and 200A Sub Panel Wire Circuit (10 Ft), Attic Conduit Run (15 Ft), Battery Protection Bollards, Circuit Relocation (10), Conduit & Wire (15 Ft), Conduit Wire Trench (10 Ft), Enphase IQ EV Charger 2, EV Power Plug, Generator Plug 50A, H-Frame Equipment Mount, Re-String Panels, SE40KUS 480V, Solar Panel Add-On, Span 40 Circuit Panel, Tesla Universal Wall Connector.
  - _C. Control:_ 4G Data Connection Plan, AC Soft Starter, Bird / Critter Guard, Consumption Monitor, Franklin aHub, Franklin Generator Module Kit, Franklin Smart Circuits Module, Whole Home Surge Protector.
  - _D. Fees:_ Inverter Install in Garage, Manufactured Home, Miscellaneous, MSP in Backyard, Remove + Discard (E) Inverter Optimizer, Remove + Discard System, Remove and Reinstall System at One Time, Special Engineering, Under Construction.
  - _E. Exclusions:_ Landscape, MSP Upgrade, Replacement of Roof Tile, Roofing Warranty, Site Grading, Smoke Alarm Upgrade, Tree Plant Removal, Trenching and backfilling, Underground Conduit.
- **Main Service**, 14 in five groups: _Main Breaker Derate_ (Panel Breaker Modification), _Supply Side_ (200A TAP Connection, Meter Socket Adapter), _Service Upgrade_ (200A MPU Overhead and Underground, 200A MSU Pedestal, 400A MPU Overhead and Underground), _Sub Panel_ (125A, 200A), _Others_ (MSP Bus Bars Replacement, MSP Conduit Repair, MSP Conduit Replace, MSP Re-Location).

**Footer, seen the same day:** a white bar fixed to the bottom of the page. On the left, for a dealer: Proposal #, EC, PH (the EC's phone), Name, Status; narrow windows hide them. An Energy Consultant gets Proposal #, Name, Address, Utility and Status instead. Together on the right on a Created proposal: Back, Design Request, More, Save. Its code leaves out Design Request once accepted, with Save Checklist and Submit Order in place of Save. More has Design Request Support, Request Site Survey, Copy Proposal, Cancel Proposal, View History, View Design Guidelines, View Financing Matrix and Back to Account.

**A saved proposal, by status (read on UAT 2026-12-22; nothing was saved there):**

- **Draft** (before plans): the builder with "Generate Plans"; bottom bar Back, Save.
- **Created** (plans generated): the builder can still be edited; "Generate Plans" is off until something changes; "Hide All Plans" / "View Plans" switch; Plans A to D side by side. Plan D is usually a purchase, without financing figures.
- **Accepted:** the builder is locked and only the accepted plan shows. The status strip, Order Documents and Order Checklist appear. Bottom bar: Back, More, Save Checklist (off until changed), Submit Order. The agreement reads "Out for Signature" once sent.
- **Removing a plan** (read from the page's code on 2026-12-31; nothing was clicked): works at once, without a question, for Plans B, C and D. The column stays, empty, with a plus button; that brings back the same Plan Type and Plan Name. A plan can only be added back once the one before it is there. Remove is off for a plan that is sent, viewed or waiting for acceptance. Generate Plans sends every plan's choice and which ones are on.
- **Plan "Actions" menu:** Preview / Share / Print Proposal (one item, the same window as View Proposal), Accept Proposal, Installation Agreement, Utility Packet, Submit Order, Cancel Proposal, Go to Financing Company Website. Plan A also has Perform Credit Check and Credit Overview (for STF: View Credit Check History). A service proposal only has Preview / Share / Print, Accept, Submit and Cancel. Sales order users can also have Addendum.
- **Plan rows are grouped** (from the page's code): the statuses (Plan, Credit, then Agreement, Utility Packet and Order once accepted), Payment Information (System Cost to APR), Incentives/Rebates/Credits, and costs (Commission, Special Disc, System Net Cost). An eye icon by Commission and by Price Per Watt hides them. "Hide All Plans" takes Plans B, C and D off at once, and "View All Plans" puts them back.
- **"More" menu:** Request Site Survey (with a count), Copy Proposal, Cancel Proposal, View History, View Design Guidelines, View Financing Matrix, Back to Account.
- **Checklist answers:** Yes / No, plus N/A for the utility packet questions, and N/A or "Will Submit Later" for the utility bill. The financing question doesn't show on every proposal. Notes hold 250 characters.
- **Upload File(s):** CSV, DOC, DOCX, JPG, PDF, PNG, PPT, PPTX, XLS, XLSX, up to 100 MB.
- **What the plan actions open** (read from the page's code on 2026-12-31; nothing was clicked):
  - **View Proposal** and Preview / Share / Print are one window. Footer: Proposal #, Prepared For, Energy Consultant, Phone; Print, Copy Link, Share.
  - **Share:** Both, Text or Email. Email has To, Cc, Bcc, Subject and Note; Text has Note and Cell (only numbers opted in to SMS).
  - **Accept** locks the proposal. If the site has an accepted one already, it links to it and offers to cancel it, with or without an email to the customer. A service order is submitted by itself.
  - **Cancel** offers to email the customer or not.
  - **Perform Credit Check** sends the finance company's application link to the primary email. **Credit Overview** has the status, borrowing limit, and expiry and update dates.
  - **Installation Agreement** and **Utility Packet** show the PDF, with Send for Signature, reminder, regenerate, cancel and an audit trail.
  - **Submit Order** warns when the utility packet wasn't sent.
- **Not opened, so what they ask is unknown:** Copy, View History, View Design Guidelines, View Financing Matrix.

## Add / Edit User (dialog, 3 tabs)

**Editing:** the email can't be changed, and the main button is Update. Someone inactive also has Deactivate Notes (250). The footer adds Reset Password (active users only), Transfer, Lock or Unlock, and Activate or Deactivate (not while locked). Read from the site's code; no real user was opened.

**User Details:** Role\* (select; default "Energy consultant"), Name\*, Email\* ("Enter Primary Email Address"), Phone\* (mask `--- --- ----`). Buttons: Cancel, Save.

**System Settings:**

- _Markup:_ System (select: Cost Per Watt (CPW) / Percentage (%)) + Value, Battery %, Adders %, Main Service %; "Hide All Equipment Costs from User" checkbox. One set for both project types.
- _System Settings:_ Residential / Commercial; "Use Default Settings for New Proposals".
- _Default Equipment_ (Manufacturer → Model; the model list depends on the manufacturer): Panels (e.g. Panasonic, Hyundai, REC), Inverter (e.g. Tesla, Enphase), Assembly.
- _Default Plan Types (Solar)_ and _(Add-On)_: Plan A–D, each a Company (lender) → Name (plan; depends on the company). Lenders seen: Credit Human, Dividend Finance, ELN, En Fin, LightReach, Solar Topps, STF, Sungage, Topcu.

**Config Settings (role permissions):** Role Name\*. For each area (Dashboard, Accounts, Sites, Proposals, Orders, Sales, Reports, Resources, Settings): a "Display in Side Menu" switch, "Full access / Full write access / Full delete access" switches, and a Feature × All / Read / Write / Delete checkbox grid. Picking a role on User Details fills this in with that role's permissions; what saving a changed grid does to the role was not tested. Rules: Write or Delete turns Read on and locks it; the three "Full" switches change every feature in the area; taking an area out of the side menu clears it, and putting it back gives Read on its first feature; Dashboard always stays readable. A new role starts with everything on, except Reports, which is read-only. Add Role is the same grid in its own window. Features: Dashboard; Account List, Chats, Proposals, Sales Order, Files, Notes, Activity Log, Contacts, Referral, Lead; Site List; Proposals; Order List; Sales; Reports List; Resources; Markup, Role, User Default, Proposal settings, Notification, Email Signature, Config SMTP.

## Conditional fields (Dealer)

| Form                                   | Control                      | Effect                                                                               |
| -------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| Add Contact, Add Referral, Add Account | "This is a business account" | Adds Company (text) and Title (select)                                               |
| Project Details                        | Is there an HOA? = Yes       | Adds Community Name (searchable select); a Save button appears once anything changes |
| Project Details                        | Current Usage = Detail       | Opens the **Utility Usage** dialog (below)                                           |
| Add New Site                           | Site Type = COM              | Adds Site Company Name\* above the address                                           |
| Design Request                         | Proposal Type = Solar Only   | Hides Battery + Qty and Battery Location                                             |
| Design Request                         | Proposal Type = Battery Only | Hides Panel + Qty and Inverter                                                       |

Project Details has no always-visible Save: a Save button appears after the first change, and leaving with unsaved edits opens **Confirm Changes** ("You have unsaved changes. Do you want to save the changes before proceeding?" with Close, Discard, Save).

## Account page (full)

- **Header actions:** Add Site, Add Proposal, Design Request, Survey Request, STF Credit Check.
- **Summary:** Name, Cell, Email, Account Rep, Account #, Source, Modified Date, Site Status; sites table (Site #, Type, Address).
- **Tabs and their tables:**

| Tab          | Route suffix | Columns                                                                                                 | Actions                                        |
| ------------ | ------------ | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Details      | `/lead`      | (the Project Details form)                                                                              |                                                |
| Proposals    | `/proposals` | Proposal #, Type, kW (DC), Panel, Panel Qty, Battery, Battery Qty, Status, Design Status, Last Modified | Active filter                                  |
| Orders       | `/orders`    | Proposal #, Type, Plan Name, Submitted On, Document Status, Engineering Status, Order Status            | Active filter                                  |
| Files        | `/files`     | Name, Date, Type                                                                                        | Filter chips All / Utility / Archive; Add File |
| Notes        | `/notes`     | Type, Proposal #, Note, Created by, Modified On                                                         | Add Note                                       |
| Activity Log | `/activity`  | Activity, Modified By, Modified On                                                                      |                                                |
| Contacts     | `/contacts`  | Name, Email, Phone, Modified                                                                            | Add Contact                                    |
| Referrals    | `/referral`  | Name, Phone, Email, Relation, Type, Modified                                                            | Add Referral                                   |

Proposals has a status filter (All, Active, Expired, Canceled, Hidden), and so does Orders (All, Active, Canceled, Hold). Both start on Active. By the site's code, files, notes and activity are saved per site, and referrals per account.

Each tab title shows a count, e.g. "Notes (n)". Empty tables show "No data found".

## Utility Usage (dialog)

- Hint: "Enter the bill amount and either On-Peak/Off-Peak or Standard kWh usage." Link: Download Template.
- Table, one row per month JAN–DEC: On Peak kWh, Off Peak kWh, STD kWh, Bill ($), Demand kW, Total kWh (calculated). Total row; "Cost / kWh for Energy".
- Buttons: Close, Clear, Import, Export, Save.

## Add New Site (dialog)

Legal Name\* ("Enter Full Legal Name"), Site Type\* (RES / COM toggle), Site Name ("Enter Site Name"), Site Company Name\* (COM only). **Site Address:** Address\*, City\*, State\* (select), Zip\*, County, Unit #. **Utility Information:** Utility\* (select + "Auto Select"), Rate Plan\* (select), Current Usage (Monthly / Annual + "Auto Calculate"), Energy Bill ($), Usage (kWh). Map preview with the empty text "To view the site, please add the address". Buttons: Cancel, Add.

**Starts with** RES, Monthly, and "Auto Select" and "Auto Calculate" on; bill $0 and usage 0. Legal Name is filled in and can't be changed. Utility and Rate Plan have no options until there is an address. **Limits (characters):** Site Name 250, Site Company Name 60, Address 100, City 30, Zip 6, County 20, Unit # 20. Not checked: how Auto Calculate works, and what opens after Add.

## Design Request (dialog)

Header: customer name, site type, address. Then:

| Section          | Control                             | Options                                                                                                             |
| ---------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Proposal Type    | "Select Only One"                   | Solar + Battery (default), Solar Only, Battery Only                                                                 |
| Panel + Qty      | "Select All That Apply" + 2 numbers | Panasonic, Hyundai, REC; Panel Qty; Desired Offset % (default 100)                                                  |
| Inverter         | "Select All That Apply"             | Tesla, Enphase                                                                                                      |
| Battery + Qty    | "Select All That Apply" + 2 numbers | Tesla, Enphase, FranklinWH (AC), FranklinWH (DC); Battery Qty; Expansion Pack Qty                                   |
| Battery Location | "Select All That Apply"             | Outside, Garage                                                                                                     |
| Main Service     | 3 selects (prefilled from the site) | Service Rating, Main Breaker, Busbar Rating                                                                         |
| Additional Notes | textarea                            |                                                                                                                     |
| Attachments      | drop zone                           | "Drop your site photos or other here, or browse"; JPG, JPEG, PNG, PDF, DOC, DOCX and other office files up to 100MB |

**Starts with** the first choice ticked in every group (Solar + Battery, Panasonic, Tesla, Tesla, Outside). No field is marked required. Expansion Pack Qty shows only while a Tesla battery is ticked. Notes hold up to 5,000 characters. Files: CSV, DOC, DOCX, JPEG, JPG, PNG, PDF, PPT, PPTX, XLS, XLSX.

**Main Service lists.** Picking a service rating also sets the breaker and busbar to the same rating.

| Service Rating | Main Breaker            | Busbar Rating |
| -------------- | ----------------------- | ------------- |
| 100            | 100                     | 100, 125      |
| 125            | 125                     | 125           |
| 150            | 150                     | 150, 200      |
| 200            | 200                     | 200, 225      |
| 400            | 200, 400                | 400           |
| 600            | 125, 150, 175, 200, 600 | 600           |
| 800            | 200, 800                | 800           |

Buttons: Cancel, Submit Request.

## Site Survey Request (dialog)

Note (textarea, up to 250 characters); file drop zone ("Supports CSV, DOC, DOCX, JPEG, JPG, PNG, PDF, PPT, PPTX, XLS, XLSX up to 100MB"). No field is marked required, and the window doesn't name the customer or site. Buttons: Cancel, Submit.

## Add Proposal

Opens the proposal builder at `/proposal/new` with an empty "Proposal Name" input ("Enter Proposal Name"), "--" production and offset, and "Add Row" in 1. System. Nothing is created until it is saved.

- **System:** the first "Add Row" fills in the default equipment, Azimuth 270 and Pitch 20. kW, kWh and Net Cost follow from Qty. Install Type groups the roof and ground mounts. "Auto Inv. Selection" is on.
- **Add-On:** asks "Do you want to proceed?" It is for battery only or changes to an existing system, and can't be turned back into a solar proposal once plans are generated.
- **Service:** asks whether this is an Existing Solar Topps Customer or a New Customer. Same rule after plans are generated.
- **Battery, Adders:** a catalog window with Search, "Show All Info", a checkbox and quantity for each item, and Cancel / Clear / Save. A new proposal starts with two adders. Main Service's add button was off on the site checked.
- **Commission:** Per Watt and Lump Sum, hidden until "Show". Base PPW is Base Cost plus Extra Cost, over the system's watts.
- **Allowances:** a type (Attic Fan, Insulation, Roofing…) and an amount. **Discounts:** Energy Consultant and Dealer, each as an amount or per watt, and "Request Price Adjustment" (not opened). **Rebate:** a code, for NGOs, military personnel and veterans.
- **Equipment Warranty:** Manufacturer Warranty, panel 25 years, inverter 10. **Installer Warranty:** Roof Penetration and Workmanship (Standard or Extended, 10 years), Racking (Standard, 25 years).
- **Notes:** an internal note, up to 2,400 characters.

## Order, from accepted to approved

The rep side was walked through on 2026-12-31, signed in as a Dealer, with a test proposal on a purchase plan, up to but not including Submit Order, and again with a loan (ICCU, 20 years). The rest (the office, and orders sent back) was read from the portal's public code and still has to be seen.

**What the rep sees, step by step**

- **Accept Proposal** asks to confirm: the proposal locks, and choosing another plan later means canceling this one and copying it or making a new one.
- **After accepting**, the other plans are hidden (View Plans) and three cards sit side by side: the plan; a status card with Order Documents under it; and the Order Checklist. The bottom bar has Back, More, Save Checklist and Submit Order.
- **The status card** lists Installation Agreement (Not Sent) and Utility Packet (Not Sent), each with Preview, then Order Checklist (Not Complete) and Order Submission (Not Ready), then Cancel Proposal and Submit Order.
- **Preview** opens the document with an Audit Trail tab and Close, Print and Send for Signature. It doesn't say who it will go to: that is the Authorized Signee on the account's Details tab. Once sent, the status is "Out for Signature" and the buttons are Close, Print, Send Reminder and Cancel Install Agreement. The audit trail then shows when it was made and emailed.
- **The checklist on a purchase plan** has six questions: home bought in the last 3 months (Yes, No); a utility bill that meets three criteria (Yes, No, N/A, Will Submit Later); the account holder's name on the packet, and the packet signed (Yes, No, N/A); the legal name on the agreement, and the agreement signed (Yes, No). Then Notes.
- **A financed plan has one more question**, first under Document Verification: "Is the customer pre-qualified or approved by the financing company?" (Yes, No). No shows "The Customer must be pre-qualified or approved by the Financing Company in order to submit the order." and the checklist stays Not Complete. Nothing else differs.
- **What turned Submit Order on:** on the purchase plan, the first two questions. The four document questions were still blank, no file was attached, and the packet wasn't sent. The agreement had already been sent. On the loan, nothing had been sent: with those two and the financing question answered the checklist was Complete, but Order Submission stayed Not Ready and Submit Order off.
- **A site has one accepted proposal.** Accepting another offers to cancel the first, with or without an email to the customer. A copied proposal has to be saved before its plans can be accepted.
- **What each utility bill answer does:** Yes and Will Submit Later complete it, without asking for the file. N/A opens a required Reason list. No keeps Submit Order off and says nothing about why.
- **Document Verification has a green check from the start**, and keeps it when "No" shows a red "must be signed" line.
- **Upload File(s)** is one drop area (CSV, DOC, DOCX, JPG, PDF, PNG, PPT, PPTX, XLS, XLSX, up to 100 MB) and doesn't ask what the file is.
- **Save Checklist** saves with "Record Updated Successfully".
- **Elsewhere:** the order is under Orders, Pending Submission, with Agreement, Utility Packet and Order Status (Ready). On the dashboard it counts under both "Documents Not Sent" and "Orders Ready To Submit".

**The rep, on the accepted proposal (from the code)**

- **Submit Order is on**, by the code, when the checklist is complete and the Installation Agreement has been sent (it doesn't have to be signed). The product owner says neither document has to be sent to submit. The loan walk-through fits the code. The redesign requires neither. Service proposals, and some leases, don't need the agreement. In the row menus, a third-party plan without a printed agreement doesn't either.
- **The Utility Packet is optional.** Submitting without it opens "Utility Packet Not Sent": it may delay approval. Buttons: Do Not Send Document, Preview and Send Document.
- **A complete checklist** needs an answer to every question outside the Utility Packet and Installation Agreement groups, which always count as complete. "No" keeps it incomplete for the financing question, and for the utility bill on a third-party plan. An answer can also ask for a note or a file (PDF, PNG or JPG, 10 MB). Our prototype takes any answer to every question instead.
- **Saving the checklist** also happens by itself on Submit Order.
- **Once submitted**, the checklist is locked and an order document can't be removed. Order Documents still takes uploads.

**The office, on the order**

- An Order Processor can only save, cancel or hold an order that is assigned to them. An Order Processor Admin can on any. Canceled, approved and held orders are locked.
- The rep's checklist notes are on the order's Overview, as "Order Checklist Notes". Only the office has Upload Documents beside Order Docs there.
- **Order Approval:** Yes approves. No asks whether it needs the Account Rep: Yes makes it Attention Required, No rejects it. Approving or rejecting then asks "Would you like to send a notification?" (No / Yes, Notify). Attention Required is saved without that question.
- Hold and Cancel ask for a reason and who to notify (customer, DRM, dealer, account rep).

**When an order is sent back**

- It appears on the dashboard's "Order submitted requires attention" card.
- The row menu there lists Install Agreement, Utility Packet, Submit Order, Cancel Proposal and View Proposal, but the code behind each one is empty.
- **The redesign** gives the dealer a list of what to fix and a Submit Again button instead (`src/features/orders/fixReasons.ts` has the reasons).
- The checklist stays locked and Submit Order does nothing, since the order already exists. No "submit again" was found in the code. The only ways to answer the office seem to be Order Documents, Files, Notes, Chat and Request Addendum.

## Order page

Live: `/accountSetup/:id/site/:siteId/sales/:orderId/:tab` (tabs `commission`, `status`, `orderProcessing`, `projectOverview`). Prototype: `/accounts/:accountNumber/orders/:proposalNumber/:tab`. **Built.** Seen signed in as a Dealer on 2026-12-23.

The order opens **inside the account page**: the account card and its tabs stay, with Orders open, and the order's own tabs are under them, in this order: Commission, Overview, Processing Checklist, Project Management.

| From                                                  | Opens                   |
| ----------------------------------------------------- | ----------------------- |
| A row in the Orders list, or on Sales                 | Commission              |
| The account's Orders tab, when the site has one order | That order's Commission |
| The account's Orders tab, when it has several         | The list                |
| A row in that list, or a proposal's order link        | Overview                |
| The dashboard's orders that need attention            | Overview                |

- **Overview** (`status`): on the left Order Status (Order Status, Date Submitted, Doc Status, Eng Status, and Cancellation Date and Reason when canceled) and Proposal (number, accepted date, company, plan, amounts, PPW, term, APR, payments, commission; View Proposal); on the right Document Status (utility packet and installation agreement, each with View), Addendum(s) (Title, Status, Created Date; Request Addendum) and Order Docs (Title, File Format, Upload Date). Below, Equipment: QTY, Description, Type, Model#, Mfr., Specification, Warranty (the last two are downloads).
- **Processing Checklist:** the office's review, not the dealer's order checklist. Four parts, each with "(x of y questions are answered)", Yes / No / N/A and Notes (300): 1. Order Validation (Utility Bill, Parcel Assessor Information, Financed Projects), 2. Document Approval, 3. Engineering, 4. Order Approval.
- **Project Management:** Current Stage, Project #, Agreement #, Refresh, then four phases. An order with no progress yet gets an "Order Status Update" pop-up first.
  1. Verification: Sales Order, Site Survey, Loan App, Agreement
  2. Approvals: Design, Permit, HOA, Reservation, Interconnection
  3. Installation: Install, Electrical, Battery, Panel Upgrade, Derate, MSA, Roof
  4. Completion: City Inspection, Utility Docs, Commissioning, Monitoring, Bird Screen
- **Commission:** Net Commission, Paid, Pending; System Cost, Markup, COS, Disc, FC, Sales Price, Back Charged; Milestone M1 (sales order, survey, agreement, NTP) and M2 (reservation, permit, roof, install); Account Summary (Payment Type, Amount, Applied to, Category, Date, Payment method, Notes).
- `/orderStatus/:projectId` shows the same phases on their own, with "Back to list". Not rebuilt separately.

## Chat (top bar)

**Built** as part of the portal. Read from the public code of the portal and its chat app on 2026-12-23; not yet seen signed in. Live shows the chat app (`/dealer-ec` on the chat subdomain) in a floating frame, for Dealers and Energy Consultants with chat turned on:

- **Window:** bottom right, 455px wide, page height or 500px; dragged by a handle or its edges. The chat icon shows an unread count and opens or closes it. `?openChat=true` in an address opens it (not built).
- **Header:** "Chat", close, "Search Chat ...", Shrink / Expand, Details.
- **One conversation** with the team, not a list. Name and time once per sender within five minutes, "(Edited)", "Last read", "… is typing", Sent / Seen by everyone, older messages load on scrolling up (the prototype has them all at once).
- **On a message:** 👍 🔥 ❤️ 😄 and more emoji; Reply, Copy; Edit, Delete and Info on your own; Mark as Unread on others'.
- **Message box:** text styling, emoji, files (pictures, video, audio, and txt, Word, Excel, PDF, PowerPoint, csv, zip, rar, 7z), drag and drop, voice recording, @ for members, # for accounts, sites and proposals. The draft is kept.
- **Details:** Chat Members (role, online), Media, Links, Documents.
- **Account page → Chats:** a tab for Dealers when chat is on, with an unread count. Opens the full chat app at that site's own conversation, in a new tab. **Built** as `/accounts/:accountNumber/chats`, on the account page instead of a new tab.
- The team's full app (chat list, favorites, campaigns, internal notes, posts) isn't for Dealers. See **Order Processor Admin** for its Chat page.

In the prototype nothing is sent: the fake API marks a message as seen, then answers it about six seconds later, so both sides can be shown.

## Support (top bar and profile menu)

**Built.** Read from the portal's public code on 2026-12-23; not yet seen signed in. A panel on the right, titled "Support":

- **Chat With Our Team** opens the chat. "Send a Link to Your Phone to Download our Chat App" sends a text to the user's phone.
- **Remote Support** opens "TeamViewer Remote Support": a paragraph, the systems it works on, the support phone number, and Close, Email (asks the team to call; then "Remote Support Request" says someone will phone with a link), Download (TeamViewer QuickSupport for the device) and Online (`quicksupport.me`).
- **Report an Issue:** Screenshot (one, up to 100 MB; can be viewed large and removed), Screen Recording (one; desktop browsers only, with a "Stop Screen Recording" button), and the issue\* in a text editor. Cancel, Submit. Also sends the page, and the user's name, email and phone.
- **We're Here To Help:** Portal Support (with "Schedule a Meeting"), Project Support, Customer Support, and Payments / Financing, each with phone numbers and an email.

## Small dialogs

- **Upload File(s):** drop zone ("Supports CSV, DOC, DOCX, JPG, PDF, PNG, PPT, PPTX, XLS, XLSX up to 100MB"). Each picked file gets Title\* (its name, up to 250 characters; no two the same) and a delete button. "Add all to Utility" files them under Utility, otherwise they have no type. Cancel, Clear All, Save.
- **Add Note:** Note\* (textarea, up to 2,400), Pin Note (checkbox; pinned notes stay first in the list, with a pin), Notify to: Account Rep, DRM, Order Processor (checkboxes; other user types see others); Cancel, Save.
- **Add Contact:** Legal Name\* (100), Email\* (49), CC and BCC behind a plus (10 emails each), Phone (type + number, SMS Opt-In, primary star), Role (Agent / Homeowner; can be cleared), Contact Notes (500), "This is a business account" (→ Company, Title); Cancel, Save.
- **Add Referral:** Legal Name\* (100), Relation (Brother, Father, Friend, Mother; can be cleared), Email\* (49; must not belong to anyone else), CC and BCC, Phone (type + number, SMS Opt-In), Note (500), "This is a business account"; Cancel, Add. The table's Type column isn't asked for.

## Settings (`/salesSettings`, profile menu)

Tabs: Dealer Information, System, Proposals, Roles, Users. The form tabs have Add User and Update.

**Dealer Information** (numbered sections):

1. **User Profile:** Upload Profile Image; Name, Email\* (locked), Phone, Position (select), DRM (locked).
2. **Email Signature Configuration:** "Use Your Own Email ID for Outgoing Emails" toggle (default sender is a no-reply address; turning it on asks for an Email ID and its **password**); Signature (rich text editor).
3. **Company Info:** Company Name and DBA, "Display as Company Name" on either, and EIN\* (all locked); Name in Proposal.
4. **Company Address:** "Different Billing Address" toggle; Address\*, Unit #, City\*, State\*, Zip\*.
5. **ACH Accounting Detail:** Bank Name, Account Number, Routing Number. (Prototype uses obviously fake values only.)
6. **Display in Proposal (Default):** Residential / Commercial; toggles with descriptions: Cash Flow, Cost Breakdown, Manufacturer (Mfr.) Details, Payment, Price Per Watt (PPW), Proposal Name, STF Buyout.

**System:** four sets of the same fields, "Settings" or "New User Default" × Residential or Commercial. Each has "Use Default Settings for New Proposals", then 1. Markup, 2. Default Equipment, 3. Default Plan Types (Solar), 4. Default Plan Types (Add-On) — the same fields as Add User → System Settings. "Reset to Default".

**Proposals (branding):** Logo upload (JPG or PNG up to 500KB, 696 × 111) with Preview; Template (Residential / Commercial; Template 1–3, each with Preview); Brand Colors (Primary, Secondary, Preview); Background Images – Residential (Solar / Add-On; JPG or PNG up to 1MB, 1728 × 997); "Reset to Default".

**Roles:** "Add Role"; table Role Name, Modified, Status.

## Still to map (Dealer)

- **STF Credit Check:** skipped on purpose, because opening it may start a real credit check. Ask the team for a screenshot or the field list.
- **Design (proposal page):** opens the separate Design Studio app at `/dstudio/`, which is not part of this redesign.
- Row menus (⋯) on the lists, and proposal "Actions".

## Order Processor Admin

Seen signed in on the live portal on 2026-12-23 (read only; nothing was saved, assigned or sent). **Built.** They see every dealer's records.

- **Dashboard:** search, then five counts that pick the list below: Orders Pending Review, Orders Under Review, Orders Require Attention, Orders Pending Submission, Proposals must be manually accepted.
- **Orders:** tabs Submitted and Pending Submission. Submitted: Agreement #, Type, Name, Processor, Order, Document and Engineering Status, Submitted, Account Rep. Row menu: Assign To, View Order, Cancel Order, Hold. Checked rows can be assigned together; ours can also be canceled, held and taken off hold together, from the Actions button.
- **An order:** a facts card (customer, dealer and rep, agreement and its three statuses, DRM, project, source), tabs Overview, Proposal, Processing Checklist, Accounting and Project Management, and a footer with Assign to, Go to Orders, Cancel, Hold and, on the checklist, Save. The questions are in `src/features/orders/orderReview.ts`.
- **Request:** tabs New, In Progress, and Completed / Canceled. Live shows Status on the last tab only; ours shows it on all three. A request opens in a window with Design Request and History. Actions: Start Design, Assign to Me / Unassign from Me, Cancel.
- **Chat:** people on the left (Message Multiple Contacts, Search, All / Unread / Mention, Open Chat in New Tab, Favorites, Users, Campaigns), the conversation on the right.
- **Message Multiple Contacts:** "Select Contacts" (Name, Role, Sales Organization, search, Contacts Selected, Create Message), then one message with a suggested campaign name that can be changed, and a Contact List with Add Additional Contacts and a remove button for each. No @ or # lists. It goes to each person in their own chat. **Campaigns** lists those sent, under All only; one shows its name, when it was created, the message and the contacts. Read from live's public chat code on 2026-12-23; the windows weren't seen signed in.
- **Accounts, Sites, Proposals, Sales, Reports:** the dealer's pages with other columns, filters and row menus. Sites adds Update Site Status and Delete.
- **Account page:** Add Proposal, Add Site, Survey Request, Site Survey Complete, STF Credit Check. No Design Studio or Design Request.
- **A proposal:** the footer has Design Complete in place of Design Request; More also has Site Survey Complete.
- **Users:** a list of dealers. View opens User Details (Dealer & Company Info); the menu has Deactivate, Reset Password and Login as Dealer.

**Not seen:** Profile, and exactly when Document and Engineering Status change. **Not built:** adding an Accounting entry (off on live too), Unlock Proposal, document previews, and the plain Order Processor role.

## DRM (Dealer Relationship Manager)

Compared with live signed in as a DRM on 2026-12-23. Live's code calls this user type "Dealer Manager". **Built.** They see only the active dealers assigned to them.

- **Dashboard (`/drmDashboard`):** a search over accounts, sites and proposals, then five cards that pick the list below: Documents not sent (first), Orders ready to submit, Order submitted requires attention, Proposals must be manually accepted, Sales commissions Last 15 days (an amount).
- **Orders:** the dealer's tabs, Pending Submission first. Its columns leave out Proposal Type. Submitted has Account Rep before Name and no row menu. Nothing to assign, hold or review.
- **An order:** the dealer's page and tabs.
- **Accounts:** Add Account, Activate and Deactivate are there but off. Edit, View and Transfer work.
- **Account page:** the dealer's tabs without Chats. Add Proposal, Survey Request and STF Credit Check work; Add Site is there but off. No Design Request, Site Survey Complete or Add Referral.
- **A proposal:** the footer has Design Complete in place of Design Request, and no Site Survey Complete. More starts with Design Request Support.
- **Proposals:** the office's list, with a Hide item. Only History works in the row menu; the DRM acts on a proposal inside the account.
- **Sites:** as for the Order Processor Admin.
- **Sales:** the office's columns without Submit Date and Approve Date.
- **Reports:** the office's Dealer and Energy Consultant filters with the dealer's 14 columns.
- **Profile menu:** Support, Software Update, Sign Out. No Settings.
- **Users:** their dealers and the dealers' teams. Only dealers can be viewed or signed in as.
- **Add Note:** Notify to leaves out DRM.

**Not seen:** this DRM had no accepted proposals and no orders, so the row menus on Pending Submission and the dashboard, and the Proposals row menu on an accepted proposal, are from live's code or from unsent drafts. The inside of an order wasn't seen either. **Simplified:** live's search also has buttons to show one kind of result.
