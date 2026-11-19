# ESP32 IoT Smart Thermostat

An ESP32 reads a DHT11 sensor and switches a fan through a relay. It reports to a Node.js (Express) backend that stores everything in MongoDB and serves a live web dashboard.

```
ESP32 (DHT11 + relay)  --HTTPS/JSON-->  Express backend (Render)  -->  MongoDB Atlas
                                                ^
                          Dashboard (browser) --+   reads /api/*, changes the target with a PIN
```

## Project structure

```
src/                      Backend (Node.js)
  server.js               Starts the app: load config, connect database, listen
  app.js                  Builds the Express app (middleware + routes)
  config/                 Environment variables and fixed constants
  routes/                 URL -> controller wiring only
  controllers/            Validate the request, call a service, send the response
  services/               Database logic and use cases
  models/                 Mongoose schemas (Reading, Event, Device)
  validators/             Pure input checks (unit tested)
  middleware/             API key / PIN check, async wrapper, error handler
  utils/                  HttpError, CSV builder
public/                   Dashboard: index.html, css/, js/ (api, chart, view, main)
test/                     Backend unit tests
firmware/                 ESP32 (C++, PlatformIO)
  src/                    main.cpp wires the parts; Hardware, WifiManager, BackendClient, TargetStore
  lib/ThermostatCore/     Thermostat logic, event queue, JSON payloads (no Arduino code)
  include/                Config.h and Secrets.h.example
  tests/                  Tests for ThermostatCore that run on a PC
```

Request flow in the backend: **route -> controller -> service -> model**. Controllers never talk to the database, and models never see HTTP.

## API

| Endpoint | Who | Purpose |
|---|---|---|
| `POST /api/readings` | ESP32 (`x-api-key`) | Save a reading; the reply carries the target set on the dashboard |
| `POST /api/events` | ESP32 (`x-api-key`) | Save FAN_ON / FAN_OFF / TARGET_REACHED / BOOT |
| `GET /api/latest` | Dashboard | Latest reading, target, online status |
| `GET /api/readings?limit=120` | Dashboard | History for the chart |
| `GET /api/events?limit=30` | Dashboard | Event history (also `TARGET_SET` from the dashboard) |
| `GET /api/events.csv` | Anyone | CSV export |
| `PUT /api/target` | Dashboard (`x-dashboard-pin`) | Change the target temperature |
| `GET /api/health` | Anyone | Health check |

## 1. Create the free database (MongoDB Atlas)
1. Sign up at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access**: add a database user (username + strong password).
3. **Network Access**: add IP `0.0.0.0/0` (Render's IP changes, so it must be open; the strong password protects it).
4. **Connect -> Drivers**: copy the connection string, put your password in it, and add the database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/thermostat?retryWrites=true&w=majority`

## 2. Run the backend locally
```
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
```
Edit `.env`: your connection string, a long random `API_KEY`, and a `DASHBOARD_PIN`. Then:
```
npm start
npm test        (runs the unit tests)
```
Open http://localhost:3000. Test the API without the ESP32 (PowerShell):
```
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/readings -Headers @{"x-api-key"="YOUR_API_KEY"} -ContentType "application/json" -Body '{"deviceId":"esp32-01","temp":30.5,"hum":65,"fan":false,"target":30}'
```
The dashboard should show 30.5 °C within a few seconds.

## 3. Push to GitHub
```
git init
git add .
git commit -m "ESP32 thermostat: backend, dashboard and firmware"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```
`.gitignore` keeps `.env` and `firmware/include/Secrets.h` out of GitHub.

## 4. Deploy on Render (free)
1. render.com -> **New + -> Web Service** -> connect the GitHub repo.
2. Runtime **Node**, Build Command `npm install`, Start Command `npm start`, instance type **Free**.
3. Environment variables: `MONGODB_URI`, `API_KEY`, `DASHBOARD_PIN` (same values as your `.env`).
4. Deploy. Your public URL (`https://xxxx.onrender.com`) is the **Backend Deployment URL** for your report.

Free-tier notes:
- A free Render service sleeps after about 15 minutes without traffic and needs roughly a minute to wake. While the ESP32 is powered and posting every 15 seconds, it stays awake. If the dashboard says "backend unreachable", wait a minute and refresh.
- Readings are deleted automatically after 30 days (events after 180) so the free 512 MB database does not fill up.
- Free-tier limits change, so check the current Render and MongoDB Atlas pricing pages.

## 5. Flash the ESP32
1. In VS Code, open the `firmware` folder as the PlatformIO project.
2. Copy `include/Secrets.h.example` to `include/Secrets.h` (Windows: `copy include\Secrets.h.example include\Secrets.h`) and fill in your Wi-Fi, Render URL and API key.
3. Check `include/Config.h`, especially `kRelayActiveLow` (set it to match your relay module).
4. Upload. The Serial Monitor shows `POST /api/readings -> 200` when it works.

The thermostat keeps controlling the fan by itself if the Wi-Fi or backend is down; events wait in a small queue until it reconnects.

## Tests
- **Backend:** `npm test` (validators and CSV builder).
- **Firmware logic (optional, needs g++ on your PC):**
  ```
  cd firmware/tests
  g++ -std=c++11 -I../lib/ThermostatCore run_tests.cpp ../lib/ThermostatCore/*.cpp -o run_tests
  ./run_tests
  ```

## Security notes
- The ESP32 skips TLS certificate checking (`setInsecure`). Fine for a class project; for production, pin the server's root certificate.
- Anyone can read the dashboard; changing the target needs the PIN; the ESP32 needs the API key.
