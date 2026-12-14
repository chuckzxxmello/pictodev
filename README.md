<img src="https://readme-typing-svg.herokuapp.com?font=Anaheim&size=32&duration=3000&pause=2000&color=1F51FF&width=1000&lines=PICTO-trackr;Inventory+Management+System" alt="Typing SVG" />
Inventory and requisition management system for the Provincial Information and Communications Technology Office, Cavite.

![image](docs/pictodev_2_1.png)

![image](docs/pictodev_2.png)

## 1. Key features

- Maintains inventory records with item names, descriptions, serial numbers, categories, quantities, units, storage locations, availability statuses and stock thresholds, giving staff a central place to review and update office supplies and equipment.
- Highlights inventory at or below its configured stock threshold and lists unavailable items, helping staff identify records that need stock review or replenishment.
- Manages requisition records with RS and RF numbers, requester details, departments, purposes and request dates, allowing authorized staff to create, search and update requests throughout their workflow.
- Tracks requisition checking, approval, issuance and receipt through the responsible personnel and recorded dates, with workflow statuses and date sequence validation to help maintain consistent request records.
- Provides a dashboard with inventory distribution by category, recent items, stock alerts, recent requisitions and archived stock totals, with search and period filters for reviewing the displayed records.
- Archives inventory and requisition records individually or in batches, preserving their details separately from active records and restricting permanent deletion to administrators.
- Provides administrator tools for creating and editing accounts, assigning Admin, Manager and User roles, changing passwords and deleting accounts, with safeguards against removing the last administrator.
- Restricts application screens and API operations by account role, allowing regular users to view inventory and requisitions, managers to maintain operational records and administrators to manage accounts and review audit activity.
- Records sign-ins, account and role changes, inventory and requisition changes, and denied access to protected operations in an administrator-only Role Audit screen, including the acting account, role, time and affected record or fields where available.
- Supports table search, requisition workflow filters, page navigation and selectable page sizes of 10, 25 or 100 rows, making larger inventories, request lists and audit records easier to browse.
- Exports inventory, archive and dashboard table records as CSV files for use in spreadsheet applications and office reporting.
- Provides a responsive blue-and-white interface with sidebar navigation, consistent forms and dialogs, and layouts that adapt to smaller screens.
- Includes a Windows setup script that checks development dependencies, restores Angular and .NET packages, initializes a new PostgreSQL database and creates the first administrator account while preserving records in an existing installation.

## 2. System architecture

The browser runs via the Angular interface. The requests to `/api` pass through the Angular development proxy or the bundled Express server to the ASP.NET Core API. The API checks authentication and permissions before using application services and Entity Framework Core to access PostgreSQL.

```mermaid
flowchart LR
    Person["Admin, Manager or User"] --> UI["Angular 20 interface"]
    UI --> Proxy["Same-origin /api proxy"]
    Proxy --> Auth["ASP.NET Core 9<br/>JWT and account validation"]
    Auth --> Controllers["Role-protected controllers"]
    Controllers --> Services["Inventory, requisition<br/>and account services"]
    Services --> EF["Entity Framework Core<br/>Npgsql provider"]
    EF --> DB[("PostgreSQL<br/>Inventory, requisitions,<br/>archives, users and audit activity")]
    Services --> Audit["AuditTrail"]
    Audit --> EF
    Controllers --> UI
```

## 3. Userflow

### Sign-in and access

The API verifies the account behind each authenticated request. Page navigation and API permissions both depend on the assigned role.

```mermaid
flowchart TD
    Login["Enter username and password"] --> Verify{"Credentials valid?"}
    Verify -- No --> Error["Show sign-in error"]
    Error --> Login
    Verify -- Yes --> Session["Record sign-in and issue JWT"]
    Session --> Dashboard["Open dashboard"]
    Dashboard --> Role{"Account role"}
    Role -- User --> Read["View dashboard, inventory<br/>and requisitions"]
    Role -- Manager --> Staff["View dashboard<br/>Manage inventory and requisitions<br/>View archives"]
    Role -- Admin --> Admin["Operational screens<br/>User Management and Role Audit"]
    Read --> Request["Request an API operation"]
    Staff --> Request
    Admin --> Request
    Request --> Valid{"Token and current<br/>account still valid?"}
    Valid -- No --> Again["Sign in again"]
    Valid -- Yes --> Allowed{"Role permits operation?"}
    Allowed -- Yes --> Run["Execute operation"]
    Allowed -- No --> Denied["Reject operation<br/>Record denied access"]
```

### Inventory management and stock alerts

Managers and administrators maintain stock records. The dashboard uses stored quantities and thresholds to highlight items needing attention.

```mermaid
flowchart TD
    List["Open Inventory"] --> Browse["Search records<br/>Choose 10, 25 or 100 rows<br/>Navigate pages"]
    Browse --> View["Review item details"]
    Browse --> Edit["Manager or Admin<br/>Add item or select one to edit"]
    Edit --> Fields["Enter item details, quantity,<br/>unit, location and stock threshold"]
    Fields --> Save{"Input valid and<br/>operation authorized?"}
    Save -- No --> Fix["Show error and correct details"]
    Fix --> Fields
    Save -- Yes --> Store["Save inventory and audit activity"]
    Store --> List
    Store --> Alerts{"Quantity at or<br/>below threshold?"}
    Alerts -- Yes --> Low["Show in dashboard stock alerts"]
    Alerts -- No --> Normal["Show in regular inventory lists"]
    Browse --> CSV["Export filtered inventory as CSV"]
    Browse --> Archive["Select records and confirm Archive"]
```

### Tracking requisition

Managers and administrators record requester details and update workflow personnel and dates. The stored milestone dates determine the displayed status. These stages document the request process and do not represent separate approver accounts or automatic stock deductions.

```mermaid
flowchart TD
    New["Create requisition<br/>Requester, department, purpose<br/>and reference details"] --> Pending["Pending"]
    Pending --> Checked["Record checker and date<br/>Checked"]
    Checked --> Approved["Record approver and date<br/>Approved"]
    Approved --> Issued["Record issuer and date<br/>Issued"]
    Issued --> Received["Record receiver and date<br/>Completed"]
    Checked -. Save .-> Validate
    Approved -. Save .-> Validate
    Issued -. Save .-> Validate
    Received -. Save .-> Validate
    Pending -. Save .-> Validate
    Validate{"Required details and<br/>workflow dates valid?"}
    Validate -- No --> Correct["Correct the form"]
    Correct --> Validate
    Validate -- Yes --> Persist["Save requisition and audit activity"]
    Persist --> Search["Browse requests<br/>Filter by references, requester,<br/>department or workflow status"]
    Search --> Update["Select one request to edit"]
    Update --> Validate
    Search --> Archive["Select requests and confirm Archive"]
```

### Archiving data

Archiving moves records out of the active lists while retaining their details. The Archive screen lets managers and administrators switch between inventory and requisition records. Permanent deletion is available to administrators.

```mermaid
flowchart TD
    Active["Active inventory or requisition"] --> Select["Manager or Admin<br/>Select one or several records"]
    Select --> Confirm{"Confirm archiving?"}
    Confirm -- No --> Active
    Confirm -- Yes --> Store["Save archived details<br/>Remove from active list<br/>Record audit activity"]
    Store --> Archive["Open Archive<br/>Choose Inventory or Requisitions"]
    Archive --> Browse["Search, paginate or export CSV"]
    Browse --> Delete["Admin selects archived records"]
    Delete --> Final{"Confirm permanent deletion?"}
    Final -- No --> Browse
    Final -- Yes --> Removed["Permanently delete records<br/>Record audit activity"]
```

The API also provides a requisition restoration endpoint for authorized staff. The current Archive screen does not expose a restore button.

### Account administration and Role Audit

Administrators manage accounts and review recorded actions. Account changes that affect session validity require the affected user to sign in again, and the application protects the last administrator from removal or demotion.

```mermaid
flowchart TD
    Admin["Admin opens User Management"] --> Action{"Choose action"}
    Action -- Create --> Create["Enter account details,<br/>password and role"]
    Action -- Edit --> Edit["Update profile, role<br/>or password"]
    Action -- Delete --> Delete["Select accounts<br/>Confirm deletion"]
    Create --> Validate["Validate account changes"]
    Edit --> Validate
    Delete --> Validate
    Validate --> Safe{"Valid change and<br/>an Admin will remain?"}
    Safe -- No --> Error["Show error"]
    Safe -- Yes --> Save["Save account changes<br/>Record audit activity"]
    Save --> Sessions["Invalidate affected sessions<br/>when account identity, role<br/>or password changes"]
    Login["Successful sign-ins"] --> Audit[("Audit activity")]
    Ops["Recorded inventory and<br/>requisition operations"] --> Audit
    Denied["Denied protected operations"] --> Audit
    Save --> Audit
    Audit --> Review["Admin opens Role Audit"]
    Review --> Filter["Search account, role or activity<br/>Paginate and refresh"]
    Filter --> Details["Review time, actor, role,<br/>action, target and role changes"]
```

### User Workflow


```mermaid
flowchart LR
    Inventory[("Inventory")] --> Dashboard["Dashboard"]
    Requests[("Requisitions")] --> Dashboard
    Archives[("Inventory archives")] --> Dashboard
    Dashboard --> Categories["Inventory by category"]
    Dashboard --> Totals["Archived stock by period"]
    Dashboard --> Tables["Recent items<br/>Stock alerts<br/>Recent requisitions"]
    Tables --> Filter["Search and period filters"]
    Filter --> Page["Choose rows per page<br/>and navigate"]
    Filter --> Export["Export matching records"]
    Export --> CSV["CSV file"]
    CSV --> Sheet["Open in a spreadsheet"]
```

## 4. Setup (Windows)

1. Clone the repository
2. Double-click **setup.bat** (for automatic dependency installation)

- Setup requirements: [Node.js 24](https://nodejs.org/), the [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0) and **MUST REQUIRE** [PostgreSQL 17 or newer](https://www.postgresql.org/download/windows/).
- If PostgreSQL setup opens, include the server and command-line tools. Use port `5432` and remember the password you choose for the local `postgres` account. For another port, set `$env:PGPORT` in PowerShell before running setup.
- The installer restores the frontend packages including the local Angular CLI, then restores and builds the API. No global Angular installation is required.
- Enter the **PostgreSQL password** when asked. On a new database, choose and confirm a separate **PICTO admin password** of at least 12 characters. Sign in with username `admin` and that password.

### Start the application

Use two terminals at the repository root. Keep both open.

**Terminal 1 — API**

```cmd
# -- build the application
dotnet build

# -- run dotnet server --
dotnet run
```

**Terminal 2 — Angular**

```bash
ng serve
```

Open [PICTOtrackr](http://localhost:4200). Angular proxies `/api` to port `5265`. [Swagger](http://localhost:5265/swagger) is available in Development. Stop each process with Ctrl+C. If the signing key is generated at startup, sign in again after restarting the API.

### What each role can do

| Area | User | Manager | Admin |
| --- | --- | --- | --- |
| Dashboard, inventory and requisitions | View | View and manage records | View and manage records |
| Archive | No access | View | View and manage |
| User management and Role Audit | No access | No access | Manage accounts and review activity |

Use the sidebar to change screens. Search and filters narrow the records in each table. The Rows control switches between 10, 25 and 100 records per page. The selection checkbox applies to the visible page.

### add a test inventory records

Only run this against a development database where you want to add fictional inventory. From the repository root in PowerShell or Git Bash, with PostgreSQL tools on PATH, run

```sh
psql -X -h localhost -U postgres -d pictodb -v ON_ERROR_STOP=1 -f ./populate-inventory.sql
```

## 5. Troubleshooting

- **Installation interrupted** — Finish any pending installer, open a new terminal and rerun `setup.bat`. Stop running API and Angular processes before restoring packages.
- **Database connection failed** — Check the local PostgreSQL service, port and password. Run `setup.bat --database-only` to retry database setup without reinstalling npm packages or rebuilding the API.
- **Requests fail** — Confirm the API is listening on port 5265 and check `picto-ims-frontend/src/proxy.conf.json`. Start Angular with the npm command above.
- **Checking a change** — Run `dotnet build PictoIMS.API` and `npm --prefix picto-ims-frontend run build`.
