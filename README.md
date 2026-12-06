## Contributors

| Name | Role |
|---|---|
| Jeffrinops | Project Contributor – Development and Implementation |
| Aswin1310 | Project Contributor – Development and Implementation |



# Server Monitoring System (SMS)
The entire application can be monitored from one page.

A full-stack, enterprise-grade infrastructure and application monitoring platform designed with safety-first, read-only principles. SMS combines Prometheus time-series metrics, Prometheus Blackbox Exporter synthetic availability probing, Node Exporter system telemetry, Grafana visualizations, PostgreSQL metadata and event history, and a modern React administrative dashboard.

---

## 1. Project Title

**Server Monitoring System (SMS)** — Modern, Distributed Server & Application Observability Platform

---

## 2. Project Overview

The **Server Monitoring System (SMS)** is an observability and infrastructure tracking platform built to monitor Linux servers and web applications in real time without invasive agent software or write permissions.

### Core Architecture Philosophy
- **Separation of Concerns**: Prometheus stores time-series metric data; PostgreSQL stores entity metadata (servers, applications), state change events, and email alert histories. Metric data is never duplicated inside relational tables.
- **Safety-First & Read-Only**: SMS operates strictly in a read-only capacity against monitored infrastructure. It never executes remote commands, restarts processes, or modifies monitored servers.
- **Dynamic Target Discovery**: Target endpoints added or updated through the administrative UI are instantly synchronized into Prometheus JSON target files (`file_sd_configs`), eliminating manual configuration updates or service restarts.
- **Automated State Tracking & Alerting**: A background monitoring loop periodically verifies the health of all monitored hosts and web applications, detects state transitions (`UP → DOWN` and `DOWN → UP`), deduplicates duplicate failures, and delivers email notifications via SMTP.

---

## 3. Project Objectives

1. **Centralized Health Dashboard**: Provide DevOps and system administration teams with a unified single-pane-of-glass interface to inspect server health, application status, and metric trends.
2. **Dynamic Configuration**: Eliminate static configuration files by persisting targets in PostgreSQL and dynamically streaming them to Prometheus via automated file service discovery.
3. **Decoupled Architecture**: Maintain a clear boundary between real-time telemetry (Prometheus) and persistent relational audit logs (PostgreSQL).
4. **Noise-Free Alerting**: Implement state-transition deduplication so that administrators only receive email notifications when a status flips, avoiding spam during prolonged downtime.
5. **Zero-Friction Local Development**: Offer a built-in Mock Mode so developers can test the complete frontend and backend workflow without requiring active Prometheus or Exporter instances.

---

## 4. Key Features

- **Dynamic Target Discovery (`file_sd_configs`)**: When servers or applications are added, edited, toggled, or deleted via the UI, the backend atomically regenerates `servers.json` and `applications.json` targets for Prometheus.
- **Dual-Mode Metric Engine**:
  - **Live Mode**: Queries the Prometheus HTTP API (`/api/v1/query`) for real-time CPU, RAM, disk, server reachability, and application probe responses.
  - **Mock Mode**: Automatically activated when `PROMETHEUS_URL` is omitted, returning simulated metrics for isolated development and stakeholder demos.
- **Application Availability Probing**: Probes external or internal HTTP/HTTPS endpoints via Prometheus Blackbox Exporter (`http_2xx` module), capturing HTTP status codes and latency.
- **Server Resource Telemetry**: Queries Node Exporter on port `9100` to calculate real-time CPU utilization (`%`), memory consumption (`Total`, `Used`, `Available`), and disk usage across file system mountpoints.
- **Event Lifecycle & Smart Deduplication**:
  - `UP → DOWN`: Logs an unresolved failure event and triggers an immediate DOWN email alert.
  - `DOWN → DOWN`: Suppressed; prevents duplicate alerts for ongoing outages.
  - `DOWN → UP`: Marks the open event as resolved, logs a recovery event, and dispatches a RECOVERY email alert.
- **Administrator Authentication**: JWT-based session management with bcrypt password hashing (12 salt rounds), automatic initial admin seeding from environment variables, and protected REST routes.
- **Embedded & External Grafana Telemetry**: Deep-dive analytics with direct deep links or toggleable embedded Grafana dashboards inside the admin portal.
- **Containerized Stack**: Complete multi-container Docker Compose configuration linking PostgreSQL 18, Express, React/Nginx, Prometheus, Blackbox Exporter, and Grafana with persistent volumes and health checks.

---

## 5. Technology Stack

### Backend
| Component | Technology | Version / Details |
|---|---|---|
| Runtime | Node.js | v18+ (v22 Alpine in Docker) |
| Framework | Express.js | v5.3.0 |
| Database Driver | `pg` (node-postgres) | v8.23.1 with connection pooling |
| Security | Helmet, CORS, bcryptjs | HTTP security headers, 12 salt rounds |
| Authentication | JSON Web Tokens (`jsonwebtoken`) | Stateless Bearer token verification |
| Validation | `express-validator` | Request payload sanitization |
| HTTP Client | Axios | PromQL API query execution |
| Scheduling | Built-in JavaScript Timers | Configurable periodic monitor loop |
| Email Transport | Nodemailer | SMTP transport with HTML/Plaintext |
| Logging | Winston & Morgan | Structured logging and HTTP request logs |

### Frontend
| Component | Technology | Version / Details |
|---|---|---|
| Library / Tooling | React 18 & Vite | Fast HMR and optimized production bundles |
| Styling | Tailwind CSS & PostCSS | Custom dark navy theme (`#0b1329`) |
| Routing | React Router DOM | Client-side routing with protected routes |
| HTTP Client | Axios | Centralized client with auth & error interceptors |
| Icons | Lucide React | High-performance SVG icon system |
| Web Server (Prod) | Nginx Alpine | Serves static assets & reverse proxies `/api/` |

### Infrastructure & Observability
| Component | Technology | Description |
|---|---|---|
| Database | PostgreSQL 18 Alpine | Metadata, events, alert history, user auth |
| Time-Series Engine | Prometheus | Scrapes and stores raw metric time-series |
| System Exporter | Node Exporter | Linux host hardware & OS telemetry (`:9100`) |
| Network Probe | Blackbox Exporter | HTTP/HTTPS endpoint availability (`:9115`) |
| Dashboards | Grafana | Metric visualizer & PromQL dashboard engine |
| Container Runtime | Docker & Docker Compose | Multi-container orchestration |

---

## 6. System Architecture

```mermaid
flowchart TD
    subgraph Clients["Clients & Administrators"]
        Browser["Admin Web Browser"]
    end

    subgraph DockerHost["SMS Docker Network (sms-network)"]
        subgraph WebTier["Frontend Web Tier"]
            Nginx["Nginx Reverse Proxy\n(Container: sms-frontend :5173 / :80)"]
            ReactSPA["React 18 Admin SPA"]
            Nginx --- ReactSPA
        end

        subgraph BackendTier["Backend Application Tier"]
            ExpressAPI["Express API Server\n(Container: sms-backend :3001)"]
            TargetService["Prometheus Target Service\n(Atomic File Generator)"]
            MonitorLoop["Monitor Service Loop\n(Interval: 60s)"]
            EventService["Event & Alert Engine"]
            ExpressAPI --> TargetService
            ExpressAPI --> MonitorLoop
            MonitorLoop --> EventService
        end

        subgraph StorageTier["Data & Discovery Tier"]
            PostgreSQL[("PostgreSQL 18 DB\n(Container: sms-postgres :5433->:5432)\n• servers\n• applications\n• monitoring_events\n• alert_history\n• users")]
            TargetsVolume[("Shared Volume: prometheus_targets\n• servers.json\n• applications.json")]
        end

        subgraph ObservabilityTier["Metrics & Observability Tier"]
            Prometheus["Prometheus Server\n(Container: sms-prometheus :9090)"]
            Blackbox["Blackbox Exporter\n(Container: sms-blackbox :9115)"]
            Grafana["Grafana Server\n(Container: sms-grafana :3002->:3000)"]
        end
    end

    subgraph MonitoredInfrastructure["Monitored Targets (LAN / Cloud)"]
        LinuxHost["Monitored Linux Server(s)\nNode Exporter (:9100)"]
        WebApps["Monitored Web Applications\nHTTP/HTTPS Endpoints"]
    end

    subgraph NotificationServices["External Notifications"]
        SMTPServer["SMTP Mail Server\n(Gmail, SendGrid, Internal SMTP)"]
    end

    %% Network flows
    Browser -->|HTTP :5173| Nginx
    Nginx -->|Proxy /api/ -> :3001| ExpressAPI
    ExpressAPI <-->|SQL Queries / Connection Pool| PostgreSQL
    TargetService -->|Writes Targets Atomically| TargetsVolume
    TargetsVolume -.->|file_sd_configs Read (30s)| Prometheus

    MonitorLoop -->|Query PromQL Metrics| Prometheus
    Prometheus -->|Scrape Host Metrics :9100| LinuxHost
    Prometheus -->|Scrape Probes /probe| Blackbox
    Blackbox -->|HTTP/HTTPS Probes| WebApps

    EventService -->|State Change Email Alerts| SMTPServer
    Grafana <-->|PromQL Data Source| Prometheus
    Browser -.->|Direct / Embedded Iframe :3002| Grafana
```

---

## 7. Complete Project Folder Structure

```
sms/
├── .env                                  # Root Docker environment variables (gitignored)
├── .env.example                          # Root environment template
├── .gitignore                            # Root Git ignore definitions
├── docker-compose.yml                    # Multi-container orchestration specification
├── README.md                             # Consolidated project documentation
│
├── backend/                              # Node.js / Express backend service
│   ├── .dockerignore                     # Docker build exclusions
│   ├── .env                              # Local backend environment variables (gitignored)
│   ├── .env.example                      # Backend environment template
│   ├── .gitignore                        # Backend Git ignore definitions
│   ├── Dockerfile                        # Multi-stage/Node 22 production image specification
│   ├── nodemon.json                      # Development live-reload configuration
│   ├── package.json                      # Backend dependencies and run scripts
│   ├── package-lock.json                 # Pinned backend dependency tree
│   ├── server.js                         # Application bootstrap and Express entry point
│   │
│   ├── config/                           # Service configurations
│   │   ├── db.js                         # PostgreSQL pool connection and health check
│   │   ├── email.js                      # Nodemailer SMTP transport initialization
│   │   └── prometheus.js                 # Prometheus API base URLs and query URL builders
│   │
│   ├── controllers/                      # HTTP request controllers
│   │   ├── alert.controller.js           # Read-only audit access for alert history
│   │   ├── application.controller.js     # Application CRUD endpoints
│   │   ├── auth.controller.js            # Login and current user (/me) endpoints
│   │   ├── event.controller.js           # Read-only query endpoints for monitoring events
│   │   ├── monitoring.controller.js      # Prometheus proxy and dashboard overview data
│   │   └── server.controller.js          # Server CRUD endpoints
│   │
│   ├── database/                         # Relational schema management
│   │   ├── migrate.js                    # Transactional migration execution runner
│   │   └── migrations/                   # Sequential SQL schema migrations
│   │       ├── 001_initial_schema.sql    # Base tables: servers, apps, events, alerts
│   │       ├── 002_add_prometheus_instance.sql # Adds prometheus_instance endpoint column
│   │       └── 003_add_user_authentication.sql  # Adds users table for admin authentication
│   │
│   ├── middleware/                       # Express request pipeline middleware
│   │   ├── auth.js                       # JWT Authorization Bearer validation middleware
│   │   ├── errorHandler.js               # Centralized exception formatter
│   │   └── validator.js                  # express-validator result handler
│   │
│   ├── prometheus/                       # Prometheus service configuration
│   │   ├── prometheus.yml                # Scrape configs, jobs, and relabeling rules
│   │   └── targets/                      # Local fallback directory for file discovery
│   │       ├── applications.json         # Discovered HTTP probe targets
│   │       └── servers.json              # Discovered Node Exporter scrape targets
│   │
│   ├── routes/                           # Express route declarations
│   │   ├── alert.routes.js               # /api/alerts routes
│   │   ├── application.routes.js         # /api/applications routes
│   │   ├── auth.routes.js                # /api/auth routes
│   │   ├── event.routes.js               # /api/events routes
│   │   ├── monitoring.routes.js          # /api/monitoring routes
│   │   └── server.routes.js              # /api/servers routes
│   │
│   ├── services/                         # Business logic services
│   │   ├── auth.service.js               # Admin account seed, login, and JWT verification
│   │   ├── email.service.js              # Alert formatting, dispatching, and audit logging
│   │   ├── event.service.js              # Event recording and state-transition deduplication
│   │   ├── monitor.service.js            # Periodic polling loop for servers and apps
│   │   ├── prometheus-target.service.js  # Atomic file writer for Prometheus target JSONs
│   │   └── prometheus.service.js         # PromQL query executor and mock data generator
│   │
│   └── utils/
│       └── logger.js                     # Winston logger (Console + file error logs)
│
└── frontend/                             # React 18 Admin Dashboard (Vite SPA)
    ├── .dockerignore                     # Docker build exclusions
    ├── .env                              # Local frontend environment variables (gitignored)
    ├── .env.example                      # Frontend environment template
    ├── Dockerfile                        # Multi-stage Vite build + Nginx production image
    ├── index.html                        # HTML5 document template
    ├── nginx.conf                        # Nginx static server and /api/ reverse proxy config
    ├── package.json                      # Frontend dependencies and run scripts
    ├── package-lock.json                 # Pinned frontend dependency tree
    ├── postcss.config.js                 # PostCSS Tailwind CSS processor config
    ├── tailwind.config.js                # Tailwind CSS theme configuration
    ├── vite.config.js                    # Vite bundler and dev server configuration
    │
    └── src/                              # Client application source code
        ├── App.jsx                       # Application shell, layout, and global providers
        ├── index.css                     # Global Tailwind directives and font imports
        ├── main.jsx                      # React DOM mount point
        │
        ├── components/
        │   ├── common/
        │   │   ├── ConfirmDialog.jsx     # Reusable modal confirmation for deletions
        │   │   ├── Loading.jsx           # Animated spinners and table skeleton loaders
        │   │   ├── Modal.jsx             # Accessible overlay modal dialog (ESC key support)
        │   │   ├── Notification.jsx      # Slide-in toast alerts (success, error, info)
        │   │   ├── ProtectedRoute.jsx    # Auth route guard redirecting unauthenticated users
        │   │   └── StatusBadge.jsx       # Visual status indicators (UP, DOWN, Monitored)
        │   └── layout/
        │       ├── Header.jsx            # Breadcrumbs, backend health badge, refresh, logout
        │       └── Sidebar.jsx           # Navigation links and administrator info card
        │
        ├── contexts/
        │   └── AuthContext.jsx           # JWT session state, login/logout, auto-logout
        │
        ├── hooks/
        │   └── useNotification.jsx       # Toast dispatch and notification context hook
        │
        ├── pages/
        │   ├── ApplicationManagement.jsx # Application table, URL validation, CRUD modals
        │   ├── GrafanaDashboard.jsx      # Grafana external launcher & embedded iframe
        │   ├── Login.jsx                 # Secure administrator sign-in page
        │   ├── Overview.jsx              # High-level telemetry cards and recent target lists
        │   └── ServerManagement.jsx      # Server registry table, IP validator, CRUD modals
        │
        ├── services/
        │   ├── api.js                    # Axios instance with interceptors and error handling
        │   ├── applicationService.js     # Application CRUD API calls
        │   ├── monitoringService.js      # Backend health and overview metric calls
        │   └── serverService.js          # Server CRUD API calls
        │
        └── utils/
            └── formatters.js             # Date, timestamp, and relative time helpers
```

---

## 8. Application Workflow

### Target Registration & Dynamic Discovery Workflow
```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant UI as React Admin Dashboard
    participant API as Express Backend
    participant DB as PostgreSQL Database
    participant Disk as Shared Target Volume
    participant Prom as Prometheus Server

    Admin->>UI: Adds new Server or Application
    UI->>API: POST /api/servers or /api/applications (with JWT)
    API->>API: Validate input (express-validator)
    API->>DB: INSERT into servers or applications
    DB-->>API: Persisted entity returned
    API-->>UI: 201 Created Response
    Note over API,Disk: Asynchronous Target Generation
    API->>DB: Query all active servers & monitored apps
    API->>Disk: Atomically write servers.json.tmp / applications.json.tmp
    API->>Disk: Atomic rename to servers.json / applications.json
    Prom->>Disk: Reads targets via file_sd_configs (every 30s)
    Prom->>Prom: Dynamically starts scraping new targets without restart
```

### Health Check & Notification Workflow
```mermaid
sequenceDiagram
    autonumber
    participant Loop as Monitor Service (Every 60s)
    participant Prom as Prometheus HTTP API
    participant EventMgr as Event Service
    participant DB as PostgreSQL Database
    participant SMTP as Nodemailer (SMTP)

    Loop->>DB: Fetch active servers & monitored applications
    Loop->>Prom: Query up{} and probe_success{}
    Prom-->>Loop: Status metrics (1 = UP, 0 = DOWN)

    alt Status Changed: UP to DOWN
        Loop->>EventMgr: recordEvent(type, id, 'DOWN')
        EventMgr->>DB: INSERT INTO monitoring_events (event_type=DOWN, resolved=false)
        EventMgr->>SMTP: sendDownAlert(event, name)
        SMTP-->>SMTP: Send email alert to ALERT_TO_EMAIL
        EventMgr->>DB: INSERT INTO alert_history (status='SENT')
    else Status Changed: DOWN to UP (Recovery)
        Loop->>EventMgr: recordEvent(type, id, 'UP')
        EventMgr->>DB: UPDATE monitoring_events SET resolved=true WHERE id=open_event
        EventMgr->>DB: INSERT INTO monitoring_events (event_type=UP, resolved=true)
        EventMgr->>SMTP: sendRecoveryAlert(event, name)
        SMTP-->>SMTP: Send recovery email to ALERT_TO_EMAIL
        EventMgr->>DB: INSERT INTO alert_history (status='SENT')
    else Status Unchanged (DOWN to DOWN or UP to UP)
        Loop->>Loop: Deduplicated — No events or emails generated
    end
```

---

## 9. Backend Architecture

The Express application initializes in `backend/server.js` following a structured startup sequence:
1. **Environment Configuration**: Loads `.env` via `dotenv`.
2. **Database Connectivity**: Runs `testConnection()` via `pg.Pool`. If unreachable, the server halts immediately.
3. **Database Migrations**: Invokes `runMigrations()` from `database/migrate.js` to ensure the schema is up to date before receiving HTTP requests.
4. **Admin Account Seeding**: Invokes `seedAdminAccount()` from `auth.service.js`. If no user exists, it securely hashes `ADMIN_PASSWORD` with bcrypt and creates the default admin user.
5. **Initial Target Generation**: Generates `servers.json` and `applications.json` in the configured targets directory so Prometheus has valid targets immediately on boot.
6. **Express Server Start**: Listens on the configured `PORT` (default: `3001` in Docker, `3000` locally).
7. **Periodic Monitoring Loop**: Starts `monitorService.start()`, executing an immediate cycle followed by periodic runs at `MONITOR_INTERVAL_MS` (default: 60,000 ms).
8. **Graceful Shutdown**: Listens for `SIGTERM` and `SIGINT` signals, halts new incoming requests, waits for any active monitoring cycle to complete, and drains the PostgreSQL connection pool safely.

---

## 10. Frontend Architecture

The frontend is a single-page application built with React 18, Vite, and Tailwind CSS:
- **Centralized Axios Client (`api.js`)**: Configured with a 10-second timeout, base URL from `VITE_API_BASE_URL`, and unified error mapping for network disconnects or API errors.
- **Authentication Provider (`AuthContext.jsx`)**:
  - Persists the JWT in `localStorage` under `sms_token`.
  - Automatically attaches the `Authorization: Bearer <token>` header to all outgoing requests.
  - Intercepts `401 Unauthorized` responses to clear invalid tokens and trigger an automatic redirect to `/login`.
  - Verifies session validity on boot via `GET /api/auth/me`.
- **Layout & Navigation**:
  - `Sidebar.jsx`: Dark navy navigation pane with active-route highlights and administrator status card.
  - `Header.jsx`: Dynamic breadcrumbs, live backend connectivity heartbeat indicator (`Backend Connected` / `Backend Offline`), manual refresh trigger, and logout action.
- **Pages**:
  - `Overview.jsx`: Visualizes high-level metrics (total servers, active hosts, total applications, UP/DOWN counts) and recent targets.
  - `ServerManagement.jsx`: Server registry with instant search, status filtering (`ALL`, `ACTIVE`, `INACTIVE`), and modal workflows for Add, Edit, View, and Delete.
  - `ApplicationManagement.jsx`: Application catalog with URL format validation, server assignment dropdowns, monitoring state filters, and live probe status badges.
  - `GrafanaDashboard.jsx`: Launchpad offering deep links to external Grafana dashboards and an inline iframe embedded preview.
  - `Login.jsx`: Administrator login page with validation feedback.
- **Production Container Serving**: Built with Vite and served by Nginx, which serves static assets and reverse-proxies `/api/` traffic directly to the backend container.

---

## 11. Database Design

### Entity-Relationship Diagram

```mermaid
erDiagram
    USERS {
        serial id PK
        varchar username UK
        varchar password_hash
        timestamptz created_at
    }

    SERVERS {
        serial id PK
        varchar name
        varchar ip_address UK
        text description
        boolean is_active
        varchar prometheus_instance
        timestamptz created_at
        timestamptz updated_at
    }

    APPLICATIONS {
        serial id PK
        varchar name
        varchar url
        text description
        integer server_id FK
        boolean is_monitored
        varchar current_status
        timestamptz created_at
        timestamptz updated_at
    }

    MONITORING_EVENTS {
        serial id PK
        varchar event_type
        text description
        integer server_id FK
        integer application_id FK
        boolean resolved
        timestamptz created_at
    }

    ALERT_HISTORY {
        serial id PK
        integer event_id FK
        varchar alert_type
        varchar recipient_email
        varchar subject
        text body
        varchar status
        timestamptz sent_at
    }

    SERVERS ||--o{ APPLICATIONS : "hosts"
    SERVERS ||--o{ MONITORING_EVENTS : "triggers"
    APPLICATIONS ||--o{ MONITORING_EVENTS : "triggers"
    MONITORING_EVENTS ||--o{ ALERT_HISTORY : "notifies"
```

### Table Specifications

#### 1. `servers`
Stores physical, virtual, or containerized Linux hosts.
- `id` (SERIAL PRIMARY KEY)
- `name` (VARCHAR(255) NOT NULL): Display label.
- `ip_address` (VARCHAR(45) NOT NULL UNIQUE): IPv4/IPv6 address.
- `description` (TEXT): Optional documentation.
- `is_active` (BOOLEAN DEFAULT true): Whether the server is actively monitored.
- `prometheus_instance` (VARCHAR(255)): Host and port scraped by Prometheus (e.g. `192.168.1.10:9100`).
- `created_at`, `updated_at` (TIMESTAMPTZ DEFAULT NOW()): Auto-updated via trigger.

#### 2. `applications`
Stores web applications and endpoints monitored for uptime.
- `id` (SERIAL PRIMARY KEY)
- `name` (VARCHAR(255) NOT NULL): Application display name.
- `url` (VARCHAR(500) NOT NULL): Fully qualified probe endpoint (e.g. `https://example.com/health`).
- `description` (TEXT): Optional notes.
- `server_id` (INTEGER REFERENCES servers(id) ON DELETE SET NULL): Host server reference.
- `is_monitored` (BOOLEAN DEFAULT true): Enable or pause probing.
- `current_status` (VARCHAR(10) DEFAULT 'UNKNOWN'): Last observed state (`UP`, `DOWN`, `UNKNOWN`).
- `created_at`, `updated_at` (TIMESTAMPTZ DEFAULT NOW()): Auto-updated via trigger.

#### 3. `monitoring_events`
Audit log of all detected state transitions.
- `id` (SERIAL PRIMARY KEY)
- `event_type` (VARCHAR(50) NOT NULL CHECK in `APP_DOWN`, `APP_UP`, `SERVER_DOWN`, `SERVER_UP`)
- `description` (TEXT): Contextual error or recovery details.
- `server_id` (INTEGER REFERENCES servers(id) ON DELETE CASCADE): Associated server.
- `application_id` (INTEGER REFERENCES applications(id) ON DELETE CASCADE): Associated application.
- `resolved` (BOOLEAN DEFAULT false): Set to `true` when a corresponding recovery occurs.
- `created_at` (TIMESTAMPTZ DEFAULT NOW())

#### 4. `alert_history`
Complete log of all email notifications.
- `id` (SERIAL PRIMARY KEY)
- `event_id` (INTEGER REFERENCES monitoring_events(id) ON DELETE SET NULL)
- `alert_type` (VARCHAR(50) NOT NULL CHECK in `DOWN_ALERT`, `RECOVERY_ALERT`)
- `recipient_email` (VARCHAR(255) NOT NULL)
- `subject` (VARCHAR(500))
- `body` (TEXT)
- `status` (VARCHAR(20) DEFAULT 'SENT'): `SENT`, `FAILED`, or `SKIPPED`.
- `sent_at` (TIMESTAMPTZ DEFAULT NOW())

#### 5. `users`
Single-admin credential store for authenticated operations.
- `id` (SERIAL PRIMARY KEY)
- `username` (VARCHAR(255) NOT NULL UNIQUE)
- `password_hash` (VARCHAR(255) NOT NULL)
- `created_at` (TIMESTAMPTZ DEFAULT NOW())

---

## 12. Prometheus Monitoring

Prometheus is configured in `backend/prometheus/prometheus.yml` using `file_sd_configs` for dynamic target management:

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  # Self-monitoring
  - job_name: "prometheus"
    static_configs:
      - targets: ["localhost:9090"]

  # Company Servers (scraped via Node Exporter)
  - job_name: "company-servers"
    file_sd_configs:
      - files:
          - /etc/prometheus/targets/servers.json
        refresh_interval: 30s

  # Company Applications (probed via Blackbox Exporter)
  - job_name: "company-apps"
    metrics_path: /probe
    params:
      module: [http_2xx]
    file_sd_configs:
      - files:
          - /etc/prometheus/targets/applications.json
        refresh_interval: 30s
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: blackbox-exporter:9115
```

### Atomic File Generation
The backend service (`backend/services/prometheus-target.service.js`) writes `servers.json` and `applications.json` atomically:
1. Formats JSON targets with custom labels (`server_name`, `server_ip`, `app_name`).
2. Computes an MD5 checksum against the on-disk file; skips writing if the content is unchanged.
3. Writes to a temporary `.tmp` file and renames it atomically to eliminate race conditions with Prometheus read cycles.

---

## 13. Node Exporter Integration

Each monitored Linux host must have **Prometheus Node Exporter** installed and running on port `9100`.

### Node Exporter Installation (on Monitored Hosts)
```bash
# Download and install Node Exporter (Linux amd64 example)
wget https://github.com/prometheus/node_exporter/releases/download/v1.8.2/node_exporter-1.8.2.linux-amd64.tar.gz
tar xvfz node_exporter-1.8.2.linux-amd64.tar.gz
sudo mv node_exporter-1.8.2.linux-amd64/node_exporter /usr/local/bin/

# Create systemd service
sudo tee /etc/systemd/system/node_exporter.service <<EOF
[Unit]
Description=Node Exporter
After=network.target

[Service]
User=node_exporter
ExecStart=/usr/local/bin/node_exporter

[Install]
WantedBy=default.target
EOF

# Start and enable service
sudo systemctl daemon-reload
sudo systemctl enable --now node_exporter
```

The SMS backend queries Prometheus using the `prometheus_instance` field (e.g. `<server_ip>:9100`) associated with each server record.

---

## 14. Blackbox Exporter – Application Availability Monitoring

Prometheus Blackbox Exporter (`prom/blackbox-exporter:latest`) handles external availability probes:
- Uses the `http_2xx` probing module.
- Connects to the target URL using HTTP `GET` requests.
- Validates that the response status falls within the `2xx` range.
- Records DNS resolution duration, TLS handshake time, time-to-first-byte, and overall response time.
- Returns `probe_success = 1` if healthy or `0` if unreachable or returning an error status code.

---

## 15. Grafana Dashboards and Metrics

Grafana runs as a pre-configured container (`sms-grafana`) on external port `3002` (mapped to internal port `3000`):
- Connects to Prometheus as its primary time-series data source (`http://prometheus:9090`).
- The admin dashboard features a dedicated **Grafana Dashboard** view (`/grafana`) allowing administrators to:
  - Launch Grafana directly in a new browser tab.
  - Toggle an inline embedded iframe viewer inside the SMS admin console.

> [!NOTE]
> To display Grafana within the embedded iframe, set `GF_SECURITY_ALLOW_EMBEDDING=true` and `GF_AUTH_ANONYMOUS_ENABLED=true` (or configure reverse-proxy cookie headers) in your Grafana environment.

---

## 16. Server Resource Monitoring – CPU, RAM and Storage

The backend service (`backend/services/prometheus.service.js`) executes the following verified PromQL queries against Prometheus:

### 1. CPU Usage (%)
```promql
100 - (avg by(instance) (rate(node_cpu_seconds_total{job="company-servers", mode="idle", instance="<INSTANCE>"}[5m])) * 100)
```
Measures total CPU busy time by subtracting the 5-minute average idle time rate from 100%.

### 2. Memory Usage (Bytes & %)
```promql
# Total installed RAM
node_memory_MemTotal_bytes{job="company-servers", instance="<INSTANCE>"}

# Available RAM (free + buffers + cache available for allocation)
node_memory_MemAvailable_bytes{job="company-servers", instance="<INSTANCE>"}
```
Calculates utilized RAM: `Used = Total - Available` and `Percentage = (Used / Total) * 100`.

### 3. Disk Usage (%)
```promql
100 - ((node_filesystem_avail_bytes{job="company-servers", instance="<INSTANCE>", fstype!~"tmpfs|overlay"} / node_filesystem_size_bytes{job="company-servers", instance="<INSTANCE>", fstype!~"tmpfs|overlay"}) * 100)
```
Evaluates space utilization across all physical disk partitions while excluding transient virtual filesystems (`tmpfs`, `overlay`).

### 4. Server Reachability
```promql
up{job="company-servers", instance="<INSTANCE>"}
```
Returns `1` (`UP`) or `0` (`DOWN`).

### 5. Application Availability & Response Latency
```promql
# Probe success status (1 = UP, 0 = DOWN)
probe_success{job="company-apps", instance="<TARGET_URL>"}

# Returned HTTP status code (e.g. 200, 404, 500)
probe_http_status_code{job="company-apps", instance="<TARGET_URL>"}

# Total HTTP duration in seconds
sum(probe_http_duration_seconds{job="company-apps", instance="<TARGET_URL>"})
```

---

## 17. Email Alert and Recovery Notifications

Email dispatch is managed by `backend/services/email.service.js` via Nodemailer.

### Outage Notification (`DOWN_ALERT`)
- **Subject**: `ALERT: <EntityType> "<EntityName>" is DOWN`
- **Body Context**: Entity Name, Target URL/IP, Event ID, Timestamp, Description.
- **Trigger**: Fired immediately on the first cycle an entity fails its health probe (`UP → DOWN`).

### Recovery Notification (`RECOVERY_ALERT`)
- **Subject**: `RECOVERED: <EntityType> "<EntityName>" is back UP`
- **Body Context**: Entity Name, Target URL/IP, Event ID, Recovery Timestamp, Recovery details.
- **Trigger**: Fired immediately when a previously failed entity returns a healthy status (`DOWN → UP`).

### Anti-Spam Deduplication
Before dispatching an email, `wasAlertAlreadySent(eventId, alertType)` queries `alert_history` to verify if a successful email was already sent for that specific event. All attempts are recorded with `SENT`, `FAILED`, or `SKIPPED` (if SMTP is unconfigured) in the database.

---

## 18. Authentication and Security

- **Stateless JWT Tokens**: Upon successful login (`POST /api/auth/login`), a signed JWT containing the user ID and username is issued. The default expiration is 8 hours (`JWT_EXPIRES_IN=8h`).
- **Enforced Secret Entropy**: Backend startup strictly validates that `JWT_SECRET` contains **at least 32 characters**, throwing a fatal configuration exception otherwise.
- **Bcrypt Password Encryption**: User passwords are stored using one-way bcrypt hashes generated with 12 salt rounds.
- **Initial Account Seeding**: If the database `users` table is empty on startup, the system automatically creates the admin account defined by `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
- **Protected Endpoints**: The `requireAuth` middleware validates the `Authorization: Bearer <token>` header on all `/api/servers`, `/api/applications`, `/api/events`, `/api/alerts`, and `/api/monitoring` routes.
- **Defensive HTTP Headers**: Helmet middleware automatically sets secure HTTP headers (`X-Content-Type-Options`, `X-Frame-Options`, strict referrer policies).
- **Safety Principles**: Read-only monitoring design guarantees the application never runs remote code or executes invasive write operations against target hosts.

---

## 19. Environment Variables Configuration

> [!WARNING]
> Never commit actual `.env` files or hardcoded credentials to version control. Use the provided `.env.example` templates to create local configuration files.

### 1. Root Docker Compose Configuration (`.env`)
Used by `docker-compose.yml` for multi-container orchestration.

| Variable | Required | Description | Example Placeholder |
|---|---|---|---|
| `DB_PASSWORD` | **Yes** | PostgreSQL password for `postgres` user | `secure_pg_password_123` |
| `GRAFANA_PASSWORD` | **Yes** | Initial admin password for Grafana | `secure_grafana_password_123` |
| `ADMIN_USERNAME` | No | Initial admin username (default: `admin`) | `admin` |
| `ADMIN_PASSWORD` | **Yes** | Initial admin password for SMS login | `secure_admin_password_123` |
| `JWT_SECRET` | **Yes** | Random signing key (min 32 characters) | `min_32_chars_random_jwt_secret_key_123` |
| `JWT_EXPIRES_IN` | No | Token expiration duration (default: `8h`) | `8h` |
| `SMTP_HOST` | No | SMTP relay server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | No | SMTP port (typically 587 or 465) | `587` |
| `SMTP_SECURE` | No | `true` for SSL (port 465), `false` for TLS | `false` |
| `SMTP_USER` | No | SMTP authentication username | `alerts@example.com` |
| `SMTP_PASS` | No | SMTP app password or credential | `app_specific_password_here` |
| `ALERT_FROM_EMAIL` | No | Sender address in email envelope | `alerts@example.com` |
| `ALERT_TO_EMAIL` | No | Recipient address for notifications | `devops@example.com` |

### 2. Backend Local Configuration (`backend/.env`)
Used when running the Express server directly on the host machine.

| Variable | Required | Description | Example Placeholder |
|---|---|---|---|
| `PORT` | No | HTTP listening port (default: `3000`) | `3000` |
| `NODE_ENV` | No | Environment mode (`development` / `production`) | `development` |
| `DB_HOST` | **Yes** | PostgreSQL host | `localhost` |
| `DB_PORT` | No | PostgreSQL port (default: `5432`) | `5432` |
| `DB_NAME` | **Yes** | Database name | `sms_db` |
| `DB_USER` | **Yes** | Database user | `postgres` |
| `DB_PASSWORD` | **Yes** | Database password | `secure_pg_password_123` |
| `PROMETHEUS_URL` | No | Prometheus base URL (blank = Mock Mode) | `http://localhost:9090` |
| `MONITOR_INTERVAL_MS` | No | Monitoring interval in milliseconds | `60000` |
| `PROMETHEUS_TARGETS_DIR`| No | Directory for target JSON files | `./prometheus/targets` |
| `ADMIN_USERNAME` | No | Default admin username (default: `admin`) | `admin` |
| `ADMIN_PASSWORD` | **Yes** | Initial admin password | `secure_admin_password_123` |
| `JWT_SECRET` | **Yes** | Random signing key (min 32 characters) | `min_32_chars_random_jwt_secret_key_123` |
| `JWT_EXPIRES_IN` | No | Token expiration duration (default: `8h`) | `8h` |
| `SMTP_HOST` | No | SMTP server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | No | SMTP port | `587` |
| `SMTP_SECURE` | No | `true` or `false` | `false` |
| `SMTP_USER` | No | SMTP username | `alerts@example.com` |
| `SMTP_PASS` | No | SMTP password | `app_password_here` |
| `ALERT_FROM_EMAIL` | No | Alert sender email address | `alerts@example.com` |
| `ALERT_TO_EMAIL` | No | Alert recipient email address | `admin@example.com` |

### 3. Frontend Local Configuration (`frontend/.env`)
Used by Vite during frontend development and production build.

| Variable | Required | Description | Default / Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | **Yes** | Backend REST API endpoint base URL | `http://localhost:3001/api` |
| `VITE_GRAFANA_URL` | **Yes** | Accessible Grafana dashboard URL | `http://localhost:3002` |

---

## 20. Prerequisites

Before installing SMS, verify your environment meets the minimum requirements:

- **Docker & Docker Compose** (Recommended): Docker Engine v24+ and Docker Compose v2.20+
- **Manual / Bare-Metal Local Development**:
  - **Node.js**: v18.0.0 or higher (v20+ recommended)
  - **npm**: v9.0.0 or higher
  - **PostgreSQL**: v14.0 or higher
  - **Prometheus** (Optional): v2.45+ (if not running in Mock Mode)
  - **Blackbox Exporter** (Optional): v0.24+

---

## 21. Local Installation and Setup

Follow these steps to run the backend and frontend locally on your development machine.

### Step 1: Database Setup
Using `psql` or pgAdmin, create the PostgreSQL database:
```sql
CREATE DATABASE sms_db;
```

### Step 2: Backend Configuration & Start

#### Windows (PowerShell)
```powershell
# 1. Navigate to backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Create .env from template
Copy-Item .env.example .env

# 4. Edit .env with your favorite editor (configure DB credentials and JWT_SECRET)
notepad .env

# 5. Run database migrations
npm run migrate

# 6. Start backend in development mode (hot-reload via nodemon)
npm run dev
```

#### Linux / macOS (Bash)
```bash
# 1. Navigate to backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Create .env from template
cp .env.example .env

# 4. Edit .env (configure DB credentials and JWT_SECRET)
nano .env

# 5. Run database migrations
npm run migrate

# 6. Start backend in development mode
npm run dev
```
The backend starts at **http://localhost:3000** (or `http://localhost:3001` if configured).

### Step 3: Frontend Configuration & Start

#### Windows (PowerShell)
```powershell
# 1. Open a new terminal and navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Create .env from template
Copy-Item .env.example .env

# 4. Start Vite development server
npm run dev
```

#### Linux / macOS (Bash)
```bash
# 1. Open a new terminal and navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Create .env from template
cp .env.example .env

# 4. Start Vite development server
npm run dev
```
The frontend starts at **http://localhost:5173**.

---

## 22. Docker Deployment Instructions

Docker Compose deploys the complete SMS stack: PostgreSQL, Express backend, React/Nginx frontend, Prometheus, Blackbox Exporter, and Grafana.

### Step 1: Prepare Environment File
In the project root, copy the `.env.example` file to `.env`:

```bash
# Linux / macOS
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```
Edit `.env` and fill in your passwords and secrets:
- Set `DB_PASSWORD` (database password)
- Set `GRAFANA_PASSWORD` (Grafana admin password)
- Set `ADMIN_PASSWORD` (SMS dashboard login password)
- Set `JWT_SECRET` (at least 32 characters)

### Step 2: Build and Launch Containers
```bash
# Build images and start all containers in detached mode
docker compose up --build -d
```

### Step 3: Verify Container Health
```bash
docker compose ps
```
All six containers should display status `Up` (or `healthy` for PostgreSQL).

### Useful Docker Operations
```bash
# View aggregated real-time logs
docker compose logs -f

# View logs for a specific service (e.g. backend or Prometheus)
docker compose logs -f sms-backend
docker compose logs -f prometheus

# Stop all services without deleting data
docker compose stop

# Restart all services
docker compose restart

# Stop and remove containers and networks (preserves persistent volumes)
docker compose down

# Stop and wipe all persistent volumes (CAUTION: deletes database & metrics)
docker compose down -v
```

---

## 23. Database Migrations

SMS uses an automated migration runner in `backend/database/migrate.js`:
- Tracks applied migrations inside a dedicated `_migrations` table.
- Executes SQL files from `backend/database/migrations/` in alphabetical order.
- Wraps each migration script in an explicit transaction (`BEGIN ... COMMIT`) with automatic rollback on error.
- Automatically executes on backend startup during the bootstrap sequence.

### Manual Migration Execution
```bash
cd backend
npm run migrate
```

---

## 24. Application Access URLs

| Service | Local Development URL | Docker Deployment URL | Default Credentials |
|---|---|---|---|
| **SMS Admin Dashboard** | `http://localhost:5173` | `http://localhost:5173` | Configured `ADMIN_USERNAME` / `ADMIN_PASSWORD` |
| **SMS Backend REST API** | `http://localhost:3000` | `http://localhost:3001` | Bearer JWT required (except `/api/auth/login`) |
| **API Health Check** | `http://localhost:3000/api/health` | `http://localhost:3001/api/health` | Public access |
| **Prometheus Web UI** | `http://localhost:9090` | `http://localhost:9090` | Public / internal |
| **Blackbox Exporter** | `http://localhost:9115` | `http://localhost:9115` | Public / internal |
| **Grafana Dashboard** | `http://localhost:3000` | `http://localhost:3002` | `admin` / Configured `GRAFANA_PASSWORD` |
| **PostgreSQL Database** | `localhost:5432` | `localhost:5433` (mapped) | `postgres` / Configured `DB_PASSWORD` |

---

## 25. API Endpoints

All protected endpoints require the HTTP header: `Authorization: Bearer <JWT_TOKEN>`.

### Authentication Endpoints
| Method | Endpoint | Auth | Description | Payload / Parameters |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticates admin and returns JWT | `{"username":"admin", "password":"..."}` |
| `GET` | `/api/auth/me` | Bearer | Returns current authenticated user | None |

### Health Check
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns API status, timestamp, and environment |

### Server Management Endpoints
| Method | Endpoint | Auth | Description | Request Body / Params |
|---|---|---|---|---|
| `GET` | `/api/servers` | Bearer | List all registered servers | None |
| `GET` | `/api/servers/:id` | Bearer | Get server details by ID | `:id` (integer) |
| `POST` | `/api/servers` | Bearer | Register a new server | `{"name":"Host 01", "ip_address":"192.168.1.10", "description":"...", "prometheus_instance":"192.168.1.10:9100"}` |
| `PUT` | `/api/servers/:id` | Bearer | Update server metadata or active status | `{"name":"...", "ip_address":"...", "is_active":false, "prometheus_instance":"..."}` |
| `DELETE` | `/api/servers/:id` | Bearer | Delete server from database | `:id` (integer) |

### Application Management Endpoints
| Method | Endpoint | Auth | Description | Request Body / Params |
|---|---|---|---|---|
| `GET` | `/api/applications` | Bearer | List all registered applications | None |
| `GET` | `/api/applications/:id` | Bearer | Get application by ID | `:id` (integer) |
| `POST` | `/api/applications` | Bearer | Register a new application probe target | `{"name":"App", "url":"https://example.com", "server_id":1, "is_monitored":true}` |
| `PUT` | `/api/applications/:id` | Bearer | Update application details or pause probing | `{"name":"...", "url":"...", "server_id":1, "is_monitored":false, "current_status":"UP"}` |
| `DELETE` | `/api/applications/:id` | Bearer | Delete application from database | `:id` (integer) |

### Telemetry & Monitoring Endpoints (Prometheus Proxy)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/monitoring/overview` | Bearer | Aggregated summary counts (servers, apps, alerts, open events) |
| `GET` | `/api/monitoring/server-status/:serverIp`| Bearer | Returns server status (`UP` / `DOWN`) via Node Exporter |
| `GET` | `/api/monitoring/cpu/:serverIp` | Bearer | Returns CPU usage percentage |
| `GET` | `/api/monitoring/memory/:serverIp` | Bearer | Returns RAM usage percentage and byte metrics |
| `GET` | `/api/monitoring/disk/:serverIp` | Bearer | Returns disk usage percentage by mountpoint |
| `GET` | `/api/monitoring/app-status/:appId` | Bearer | Returns application probe status (`UP` / `DOWN`) and status code |
| `GET` | `/api/monitoring/app-response/:appId` | Bearer | Returns application probe HTTP response time in milliseconds |

### Events & Audit Endpoints (Read-Only)
| Method | Endpoint | Auth | Description | Query Parameters |
|---|---|---|---|---|
| `GET` | `/api/events` | Bearer | List events with pagination and filtering | `event_type`, `server_id`, `application_id`, `resolved`, `limit`, `offset` |
| `GET` | `/api/events/:id` | Bearer | Get event details by ID | `:id` (integer) |

### Alert History Endpoints (Read-Only)
| Method | Endpoint | Auth | Description | Query Parameters |
|---|---|---|---|---|
| `GET` | `/api/alerts` | Bearer | List email alerts with pagination | `alert_type`, `status`, `limit`, `offset` |
| `GET` | `/api/alerts/:id` | Bearer | Get alert details by ID | `:id` (integer) |

---

## 26. Troubleshooting

### 1. Backend Fails to Start: "JWT_SECRET must be configured and contain at least 32 characters"
- **Cause**: The `JWT_SECRET` variable is missing, empty, or shorter than 32 characters.
- **Resolution**: Generate a 32+ character random string and assign it to `JWT_SECRET` in your `.env` file:
  ```bash
  # Generate a 32-character secret using Node.js
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

### 2. Database Connection Error: "ECONNREFUSED 127.0.0.1:5432"
- **Cause**: PostgreSQL is not running or is configured on an unexpected port.
- **Resolution**:
  - In Docker, PostgreSQL is exposed on host port `5433` (to avoid conflicts with local PostgreSQL running on `5432`). Ensure `.env` sets `DB_PORT=5432` inside Docker, or `5433` when connecting from your host machine.
  - Verify container status with `docker compose ps` and check logs: `docker compose logs sms-postgres`.

### 3. Prometheus Target File Discovery Not Updating
- **Cause**: File permissions or volume mounting issues between the backend and Prometheus containers.
- **Resolution**:
  - Confirm that the `prometheus_targets` volume is mounted in `docker-compose.yml` for both `sms-backend` (read/write) and `prometheus` (read-only at `/etc/prometheus/targets`).
  - Check backend logs: `docker compose logs sms-backend | grep "Prometheus"` to verify `regenerateTargets()` is executing without errors.

### 4. Emails Not Sending: "SMTP not configured — email alerts disabled"
- **Cause**: One or more of `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are unset in `.env`.
- **Resolution**: Provide valid SMTP credentials in `.env`. For Gmail, ensure 2-Step Verification is active and use an **App Password** rather than your primary account password.

### 5. Grafana Embedded Viewer Displays Blank or Refuses Connection
- **Cause**: Browser security policies block embedding external websites in iframes if X-Frame-Options or Content-Security-Policy headers forbid it.
- **Resolution**: In Grafana configuration (`grafana.ini` or environment variables), set:
  ```env
  GF_SECURITY_ALLOW_EMBEDDING=true
  GF_AUTH_ANONYMOUS_ENABLED=true
  ```
  Alternatively, use the **Launch Grafana** button to open the dashboard directly in a new browser tab.

---

## 27. Production Deployment Considerations

1. **SSL/TLS Encryption**:
   - Terminate SSL/TLS at an ingress reverse proxy (such as Nginx, Traefik, or Caddy) in front of the application.
   - Use automated Let's Encrypt certificates (`certbot`) for HTTPS.
2. **Exposed Port Security**:
   - Never expose Prometheus (`9090`), Blackbox Exporter (`9115`), or PostgreSQL (`5433/5432`) directly to the public internet.
   - Restrict access to internal VPNs or bind ports strictly to `127.0.0.1`.
3. **Database Maintenance & Backups**:
   - Schedule automated daily PostgreSQL backups:
     ```bash
     docker exec -t sms-postgres pg_dump -U postgres sms_db > sms_db_backup_$(date +%F).sql
     ```
4. **Credential Rotation**:
   - Regularly rotate `JWT_SECRET`, database passwords, and SMTP credentials.
5. **Prometheus Retention Policy**:
   - Configure metric storage retention limits in `docker-compose.yml` (e.g. `--storage.tsdb.retention.time=30d`) to prevent unbounded disk growth.

---

## License

ISC License. Built for enterprise infrastructure monitoring and observability.
