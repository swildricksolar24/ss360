# Live portal map

Inventory of every page in the live Solar Suite 360 portal (portal.solartopps.com). It is filled in during Phase 2: the user signs in, and Claude reads each page without changing anything.

For each page, record:

- **Route:** the live URL path, and the route it gets in this app
- **Purpose:** who uses it and why
- **Layout:** regions and order
- **Data:** table columns, or form fields with type, required flag and options
- **Filters, tabs and search**
- **Actions:** buttons and menus, and what each one does
- **States:** empty, loading, error, and status variants
- **Status:** mapped / designed in Figma / built

Never paste real customer data here. Describe the shape, e.g. "phone, US format".

## Sections

| Section   | Live path | App route    | Status                                                                  |
| --------- | --------- | ------------ | ----------------------------------------------------------------------- |
| Login     | `/login`  | `/login`     | Fields known; placeholder built                                         |
| Dashboard | ?         | `/dashboard` | Not mapped                                                              |
| Chat      | ?         | `/chat`      | Not mapped                                                              |
| Requests  | ?         | `/requests`  | Design Requests list and Proposal Design Request form designed in Figma |
| Orders    | ?         | `/orders`    | Not mapped                                                              |
| Accounts  | ?         | `/accounts`  | Not mapped                                                              |
| Sites     | ?         | `/sites`     | Not mapped                                                              |
| Proposals | ?         | `/proposals` | Not mapped                                                              |
| Sales     | ?         | `/sales`     | Not mapped                                                              |
| Reports   | ?         | `/reports`   | Not mapped                                                              |
| Resources | ?         | `/resources` | Not mapped                                                              |
| Users     | ?         | `/users`     | Not mapped                                                              |

## Login (`/login`)

- **Tabs:** Login, Register for Account
- **Login fields:** Email (text), Password (password, with a show/hide toggle), Remember Me (checkbox)
- **Actions:** Sign In (submit), Forgot password? (link to `/forgotpassword`)
- **Branding:** the "SOLAR SUITE 360" wordmark above a centered card
