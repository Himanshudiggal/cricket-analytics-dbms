# Cricify

**[Open the live demo](https://himanshudiggal.github.io/cricket-analytics-dbms/)** · No account needed. GitHub Pages serves a read-only snapshot of the match archive. Each push to main rebuilds it with `npm run pages`. Authentication and database writes are available only in the server edition.

Explore batting and bowling records from **3,321 matches** across 2024 and 2025. Search 4,396 player identities, open a career summary, or compare two players side by side. Coverage is limited to the bundled Cricsheet files.

![Cricify dashboard showing the monthly match count and batting and bowling leaders](docs/overview.png)

## Run the demo

Use Node.js 24.13+ or Node 26 and npm. From the repository root run

```sh
npm run setup
npm run demo
```

Wait for `Cricify on port 5001`, open [localhost](http://127.0.0.1:5001) and select **Open demo**. The first run builds React and imports the archive into an in-memory SQLite database. No MySQL login or environment file is needed. Use `DEMO_LIMIT=50 npm run demo` for a quick subset. Stop with Ctrl+C. Restarting clears the session and database.

Try **Compare** with `V Kohli` and `RG Sharma`. Choose a name from each search list. Select a name again to replace it.

![Player comparison showing runs, boundaries, wickets and year-by-year records](docs/compare.png)

## How it works

- React, Vite, React Router, Axios and CSS power the responsive interface. The app uses a same-origin Express API.
- The importer reads numbered JSON files in `database/cricsheet/matches`. It uses the file number as the match ID and a numeric representation of each Cricsheet person ID to distinguish namesakes. Each match is committed in one transaction. A rerun skips existing match IDs. Corrections to existing JSON files require a fresh import in a new database.
- Batting and bowling totals are stored per match, including multiple innings. Bowling wickets exclude run outs. Wides do not count as balls faced. Wides and no-balls do not count as legal balls bowled. Economy is normalized to six balls. Batting averages use dismissals and show a dash when undefined.
- The monthly selector only changes the chart. Rankings span the entire archive and combine formats. Years refer to match start dates. Super overs are excluded. The pitch illustration is decorative.
- Data source: [Cricsheet](https://cricsheet.org/). Statistics are derived from the bundled match data.

## MySQL installation

Use a **new empty MySQL 8.4 database**. The old schema is incompatible. Keep an existing installation intact and back it up before switching. None of the initialization scripts drops a database. Run the three scripts once with a schema owner, replacing the local example names as needed.

```sh
mysql -u schema_owner -p cricify < database/schema.sql
mysql -u schema_owner -p cricify < database/seed.sql
mysql -u schema_owner -p cricify < database/views.sql
cp backend/.env.example backend/.env
openssl rand -hex 32
```

Put the generated value in JWT_SECRET and fill in the database settings locally. Use separate, limited accounts. The importer needs SELECT and INSERT on match and player tables. The provisioning account needs role lookup and user creation. The API needs SELECT on the relevant tables and views plus INSERT and UPDATE on batting_stats. Override DB_USER and DB_PASSWORD with process environment variables for provisioning and import.

```sh
npm --prefix backend run import
# Supply EMAIL, DISPLAY_NAME, USER_PASSWORD and ROLE via your environment.
npm --prefix backend run user
npm run build
npm start
```

The user script accepts passwords of 12 characters or more up to 72 bytes. The default role is coach. Remove provisioning variables from the shell after setup. For frontend development, run the backend on 5001 and `npm --prefix frontend run dev` in another terminal. Vite proxies API requests.

## API

Sign in with POST /api/auth/login and a JSON body containing email and password. Send the returned token in the Authorization header as a Bearer token. Sessions last eight hours. The local demo has a two-hour read-only coach session. Sign-out clears the browser tab's token. A previously issued token remains valid until it expires.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /health | Database readiness |
| GET | /api/dashboard/summary, /api/dashboard/match-trend, /api/dashboard/top-performers | Archive totals, yearly volume and leaders |
| GET | /api/players?q=Kohli | Search up to 500 matches by name |
| GET | /api/players/:id/season-summary | Both disciplines by year |
| GET | /api/players/compare?player1=ID&player2=ID | Compare distinct players |
| GET | /api/stats/batting/alltime, /api/stats/bowling/top | Top 100 in each discipline |
| GET | /api/stats/batting/yearly/:id, /api/stats/player/:id/career | Yearly batting and career figures |
| GET | /api/stats/form-trend/:id?n=5, /api/stats/matches-by-month | Rolling batting form and match counts |
| POST | /api/admin/upsert-batting | Replace a match batting line as analyst or admin |

The batting endpoint requires match_id, player_id, runs and balls. Optional fields are fours, sixes, dismissal and batting_position. A replacement models a single dismissal at most and leaves the original deliveries intact. Use only for single-innings corrections. All analytics require authentication. API responses distinguish validation errors (400), invalid sessions (401), role restrictions (403) and missing records (404).

## Verification and deployment

Run `npm test` for Node's test runner and Supertest. Tests exercise real SQLite queries, scoring, authentication, invalid requests, authorized updates, errors and repeat imports. CI also builds the web app and tests an isolated MySQL instance.

Deploy with Node 24.13+ and MySQL using the build and start commands above. Set NODE_ENV=production, configure secrets through your host, and put HTTPS in front of the app. The default bind address is 127.0.0.1. Set HOST only when required by your network configuration. Never expose the demo as a hosted service. Rotate any previously committed credentials before deployment.
