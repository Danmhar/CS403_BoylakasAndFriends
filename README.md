# ESP32 IoT Smart Thermostat

An ESP32 reads a DHT11 sensor and switches a fan through a relay. It talks to a Node.js (Express) backend through an **MQTT broker** (a managed cloud broker, such as EMQX Cloud Serverless). The backend stores everything in MongoDB Atlas and serves a live web dashboard.

```
ESP32 (DHT11 + relay) <--MQTT over TLS, QoS 1--> MQTT broker <--subscribe + publish--> Express backend (Render) <--> MongoDB Atlas
                                                                                              ^
                                                              Web dashboard (browser) --------+  WebSocket /ws (live push)
                                                                                                 REST (history, CSV, target)
```

| Link | Protocol | Why |
|---|---|---|
| ESP32 <-> backend | MQTT | One open connection, tiny messages, instant target delivery, Last Will |
| Backend -> dashboard | WebSocket | The server pushes each reading and event the moment it arrives, so the browser does not poll |
| Dashboard -> backend | REST (HTTPS) | One-off requests: first load, history, CSV, PIN-protected target change |

## How the data moves

| Topic | Who publishes | Payload | Purpose |
|---|---|---|---|
| `thermostat/<id>/reading` | ESP32 | `{"temp":30.5,"hum":65,"fan":false,"target":30.0}` | Sensor reading every 10 s |
| `thermostat/<id>/event` | ESP32 | `{"type":"FAN_ON","temp":31.4,"hum":66,"target":30.0,"ageSec":0}` | FAN_ON, FAN_OFF, TARGET_REACHED, BOOT |
| `thermostat/<id>/status` | ESP32 | `online` (retained); the broker sends `offline` (Last Will) | Instant online/offline |
| `thermostat/<id>/target` | Backend | `{"target":31.5}` (retained) | Target set on the dashboard, delivered instantly |

- The backend keeps a **persistent session** (fixed client id, QoS 1), so the broker holds messages while the free Render service sleeps.
- If a reading carries an outdated target, the backend publishes the current target again, so the ESP32 always converges.
- The REST ingest endpoints (`POST /api/readings`, `POST /api/events`) still exist for testing without the ESP32.

## Project structure

```
src/                      Backend (Node.js)
  server.js               Starts the app: config, database, MQTT, HTTP server
  app.js                  Builds the Express app
  config/                 Environment variables and constants
  mqtt/                   topics.js (pure), messageHandler.js (logic), index.js (the only file using the MQTT library)
  realtime/               hub.js (who gets which message), index.js (the only file using the ws library)
  routes/ controllers/    HTTP: URL -> validate -> service -> response
  services/               Use cases and database logic
  models/                 Mongoose schemas (Reading, Event, Device)
  validators/ middleware/ utils/
public/                   Dashboard: index.html, css/, js/ (api, realtime, state, chart, view, main)
test/                     Backend unit tests
firmware/                 ESP32 (C++, PlatformIO)
  src/                    main.cpp wires: Hardware, WifiManager, MqttLink, TargetStore
  lib/ThermostatCore/     Thermostat logic, event queue, JSON/topic builders (no Arduino code)
  include/                Config.h and Secrets.h.example
  tests/                  ThermostatCore tests that run on a PC
```

## WebSocket (live dashboard)
The dashboard opens `wss://<your-site>/ws`. The channel is **read-only**: the server pushes JSON messages and ignores anything a client sends.

| Message | When | `data` |
|---|---|---|
| `{"type":"reading", ...}` | The ESP32 published a reading | `deviceId, temp, hum, fan, target, createdAt` |
| `{"type":"event", ...}` | An event was recorded (FAN_ON, TARGET_SET, ...) | `deviceId, type, temp, hum, target, createdAt` |
| `{"type":"status", ...}` | The device went online/offline (Last Will) | `deviceId, online` |
| `{"type":"target", ...}` | Someone changed the target | `deviceId, target` |

- The server pings every client every 25 s, which keeps idle connections open behind Render's proxy and removes dead ones.
- If the connection drops (for example the free Render service slept), the dashboard reconnects automatically (1 s, 2 s, 4 s ... up to 30 s) and polls the REST API meanwhile. The badge next to the status shows **Live updates: on / off (polling)**.
- Changing the target stays a REST call with the PIN, so a WebSocket client cannot control the device.
- No new environment variables are needed. Render supports WebSockets on its web services.

## REST API (dashboard)

| Endpoint | Purpose |
|---|---|
| `GET /api/latest` | Latest reading, target, online status |
| `GET /api/readings?limit=120` | History for the chart |
| `GET /api/events?limit=30` | Event history |
| `GET /api/events.csv` | CSV export |
| `PUT /api/target` (`x-dashboard-pin`) | Change the target (published to the ESP32 over MQTT) |
| `GET /api/health` | Health check |
| `POST /api/readings`, `POST /api/events` (`x-api-key`) | Testing / fallback ingest |

## 1. MongoDB Atlas
1. Create a free **M0** cluster, a database user, and in **Network Access** allow `0.0.0.0/0`.
2. Copy the connection string and add the database name `thermostat`. If `npm start` fails with `queryTxt ETIMEOUT`, use the long `mongodb://` string with the three shard hosts, or add `DNS_SERVERS=8.8.8.8,1.1.1.1` to `.env`.

## 2. MQTT broker (EMQX Cloud Serverless)
The broker is a managed service, so there is nothing to install. EMQX Cloud Serverless has a free monthly quota (1 million session minutes and 1 GB of traffic at the time of writing) and needs no credit card. Check its pricing page for current limits.

1. Sign up at emqx.com/cloud, click **+ New**, choose **Serverless** (Start for free), keep the **Spend Limit at 0**, and click **Deploy**.
2. On the deployment **Overview**, copy the **Address** (the host). Serverless supports TLS only: port **8883** for MQTT. The Overview also offers a CA certificate download.
3. Open **Access Control -> Authentication** (called **Authentication & ACL** in some versions), click **Add**, and create **two** users:
   - `esp32-device` for the ESP32
   - `backend-user` for the backend
4. Keep both passwords private. They go only in `.env`, Render, and `Secrets.h`.

Any standard MQTT broker works (the code only needs host, port 8883 with TLS, username and password). HiveMQ Cloud Serverless is being retired on 2026-12-31 and no longer accepts new clusters.

## 3. Run the backend locally (without MQTT)
```
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
npm start
npm test
```
Leave `MQTT_URL` unset in your local `.env`. **Only one backend may run with MQTT enabled** (the Render one). Two backends with the same client id disconnect each other, and both would write to the same database.

## 4. Deploy on Render
Push to GitHub, create a Web Service (Build `npm install`, Start `npm start`, Free), and set these environment variables:

| Variable | Value |
|---|---|
| `MONGODB_URI` | Your Atlas connection string |
| `API_KEY` | A long random text |
| `DASHBOARD_PIN` | The PIN for changing the target |
| `MQTT_URL` | `mqtts://YOUR-DEPLOYMENT.emqxsl.com:8883` |
| `MQTT_USERNAME` | `backend-user` |
| `MQTT_PASSWORD` | The backend password you created |
| `MQTT_TLS_INSECURE` | Optional: `true` only if the log shows a certificate error |

The Render log should show `MongoDB connected`, `MQTT connected`, and `Server listening`.

A free Render service sleeps after about 15 minutes without web traffic. MQTT messages published meanwhile wait in the broker (persistent session) and are stored when the service wakes up. Opening the dashboard wakes it.

## 5. Flash the ESP32
1. Open the `firmware` folder in VS Code (PlatformIO).
2. Copy `include/Secrets.h.example` to `include/Secrets.h` and fill in the Wi-Fi, the broker host (no `mqtts://`), and the `esp32-device` credentials.
3. Check `include/Config.h`, especially `kRelayActiveLow` for your relay module.
4. Upload. The Serial Monitor shows:
   ```
   Connecting to the MQTT broker... connected
   MQTT event BOOT: sent
   MQTT reading: sent
   ```
5. Change the target on the dashboard. The Serial Monitor prints `Target updated from dashboard` within a second or two.

The thermostat keeps controlling the fan by itself when the Wi-Fi or broker is down; events wait in a small queue.

## Tests
- Backend: `npm test` (validators, CSV, MQTT topics and message handling, WebSocket hub, dashboard state logic).
- Firmware logic (optional, needs g++ on your PC):
  ```
  cd firmware/tests
  g++ -std=c++11 -I../lib/ThermostatCore run_tests.cpp ../lib/ThermostatCore/*.cpp -o run_tests
  ./run_tests
  ```

## Security notes
- The ESP32 and the backend skip TLS certificate pinning (`setInsecure` on the ESP32). Acceptable for a class project.
- Anyone can read the dashboard; changing the target needs the PIN; MQTT needs the broker credentials.
