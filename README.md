# 🌊 ShopperFlow AI - Shopper Engagement Platform

> **"HubSpot + Segment + CleverTap + ChatGPT" for Consumer Brands.**

ShopperFlow AI is an AI-first Shopper Engagement Platform and CRM built for modern consumer brands. It enables marketers to automatically understand customers, build rules-based audience segments, draft personalized copy across WhatsApp/SMS/Email/RCS, deploy campaigns, and measure conversion funnels with AI-driven co-piloting at every single step.

---

## 🚀 Product Vision & Branding

For modern consumer brands, traditional CRMs are glorified databases. Marketing tools are disconnected. Marketers spend hours manually mapping segments, copying templates, and auditing callbacks.

**ShopperFlow AI changes this.** It makes AI a first-class citizen. Marketers type a business objective like *"Bring back high-spenders who haven't ordered in 90 days"*, and the AI Campaign Copilot translates intent into rule-based segments, explains its strategic reasoning, drafts copywriting variations for all key consumer channels, and launches the campaign in a single click.

---

## 📐 Architecture Diagram

```
               +----------------------------------------+
               |         Sleek Glassmorphic UI          |
               | (Next.js 15, Tailwind, Framer Motion)  |
               +-------------------+--------------------+
                                   | HTTP REST
                                   v
               +-------------------+--------------------+
               |         CRM Service Backend            |
               |       (Next.js API routes)             |
               +----------+-----------------+-----------+
                          |                 |
     Postgres Connection  |                 | Enqueue Job
                          v                 v
               +----------+----+     +------+-----------+
               |  Prisma ORM   |     |    BullMQ /      |
               |  (PostgreSQL) |     |  Redis Queue     |
               +----------+----+     +------+-----------+
                          |                 |
                          |                 | Triggers Dispatch
                          |                 v
                          |          +------+-----------+
                          |          | Background Worker|
                          |          +------+-----------+
                          |                 |
                          |                 | POST Campaign
                          |                 v
     Callback Webhook     |          +------+-----------+
     Update Campaign      +<---------+  Channel Service |
     & Event Log Metrics             |    (Port 3001)   |
                                     +------------------+
```

---

## 📂 Folder Structure

```
d:/xeno
├── channel-service/            # Separate Channel Delivery Simulator
│   ├── Dockerfile              # Build configuration for channel service
│   └── server.js               # Node native HTTP simulated delivery pipeline
├── prisma/
│   ├── schema.prisma           # Prisma database schema definition
│   └── migrations/             # Database migration folders
├── src/
│   ├── app/                    # Next.js App Router (Pages, Layouts & API routes)
│   │   ├── api/                # Protected backend API endpoints
│   │   ├── globals.css         # Theme styles & Glassmorphic variables
│   │   ├── layout.js           # Font optimization & root structure
│   │   └── page.js             # Main workspace workspace router
│   ├── components/             # Reusable UI dashboard panels
│   │   ├── Auth.jsx            # Sign-in/Sign-up glassmorphic screens
│   │   ├── Dashboard.jsx       # Executive analytics, funnels, and charts
│   │   ├── Customers.jsx       # Shopper directory and detail pane
│   │   ├── Segments.jsx        # Nested logical rule-builder
│   │   └── Campaigns.jsx       # AI Copilot workspace & campaigns log
│   └── lib/                    # Shared core infrastructure
│       ├── auth.js             # JWT authentication helpers
│       ├── db/
│       │   ├── database.js     # Unified database client (Auto-switching Postgres/JSON)
│       │   ├── memoryDb.js     # Local JSON/In-memory database core
│       │   └── seed.js         # Realistic customer/order generator
│       ├── repositories/       # Dual-mode repository layers (User, Segment, etc.)
│       ├── services/           # Business logic layer (Segment rules engine, AI, etc.)
│       └── queue/              # Background job wrapper (BullMQ / InMemory)
├── Dockerfile                  # Main Next.js image builder
├── docker-compose.yml          # Multicontainer stack (Postgres, Redis, Apps)
├── prisma.config.ts            # Prisma v7 configuration file
└── package.json                # Project dependencies
```

---

## 🗄️ Database Schema

The database consists of 6 core relational models designed for PostgreSQL:

1. **User**: Marketer logins (Name, Email, Hashed Password, Role).
2. **Customer**: Demographic profiles (Age, Gender, City), lifetime value, purchase frequency, preferences (preferred product categories), and acquisition sources.
3. **Order**: Transaction details (Revenue, date, purchased category, item name).
4. **Segment**: Saved audience rules stored as a nested JSON structure.
5. **Campaign**: Metadata (Name, channel, template) and real-time delivery event counters (Sent, Delivered, Opened, Clicked, Converted).
6. **CampaignEventLog**: Real-time callback history logs linking campaign dispatches to status timestamps.

---

## 🧠 AI Campaign Copilot Workflow

```
Marketer Prompt (e.g. "VIP offer to Beauty shoppers")
                      │
                      v
      [AIService.generateCampaignFromCopilot]
                      │
                      v
     1. INTENT INTERPRETATION & NLP PARSING
        - Resolves "VIP" -> Lifetime Value > ₹10,000
        - Resolves "Beauty" -> Preference contains "Beauty"
                      │
                      v
     2. STRATEGIC REASONING GENERATION
        - AI explains the demographic logic and why the AOV will lift
                      │
                      v
     3. RULE BUILDER COMPILATION
        - Auto-compiles rules JSON: { combinator: "AND", rules: [...] }
                      │
                      v
     4. CHANNEL RECOMMENDATION
        - Recommends RCS, WhatsApp, or Email based on target retention
                      │
                      v
     5. MESSAGE COPYWRITING
        - Drafts copy personalized with placeholders ({name}) for SMS, WhatsApp, Email, RCS
                      │
                      v
     6. MARKETER ONE-CLICK DEPLOY
        - Saves segment -> Saves campaign -> Dispatches queue
```

---

## 📈 Scale Discussion & Strategy

### Current Architecture Assumptions (1k - 100k Users)
- Relational PostgreSQL for customer data and segmentation rules.
- Queue tasks handled in-memory or by single-instance BullMQ + Redis.
- Client-side filtering of customer arrays for rule execution (~50ms for 10k items).

### Evolving for 1M Users (Scale Out)
- **Database**: Add read-replicas for PostgreSQL. Implement indexes on common filter fields: `lifetimeValue`, `lastPurchaseDate`, `preferences`.
- **Segmentation**: Client-side filtering is no longer viable. Translate rules JSON into dynamic PostgreSQL queries (using JSONB querying or raw query builder) to execute queries directly in-database.
- **Queue**: Scale BullMQ to multiple worker threads or Kubernetes pods. Switch Redis to a clustered configuration.

### Evolving for 10M+ Users (Enterprise Scale)
- **Data Warehousing / Lakehouse**: Move customer transactions and order logs out of the transactional DB into a Columnar Database (e.g., ClickHouse, Snowflake) or a query engine (e.g., StarRocks). Customer segmentation queries will run against ClickHouse, which resolves 100M rows in milliseconds.
- **Message Dispatching**: Integrate rate-limiting queues to coordinate with SMS/WhatsApp carrier channels without overloading APIs.
- **Streaming Pipeline**: Use Apache Kafka to stream delivery callback webhooks and ingest them into a fast stream processor, updating campaign metrics in real-time without locking the main PostgreSQL DB.

---

## 🛠️ Installation & Execution

### Option A: Zero-Dependency Local Dev (Default Fallback)
If you do not have Docker, PostgreSQL, or Redis installed, our **Dual-Mode Adapter Layer** automatically falls back to a local JSON Database (`db.json`) and an In-Memory Queue. **It works out of the box with zero configuration!**

1. Install project packages:
   ```bash
   npm install
   ```
2. Build the Next.js assets:
   ```bash
   npm run build
   ```
3. Populate database seeds (1,050 customers & 5,200 orders):
   ```bash
   node src/lib/db/seed.js
   ```
4. Start both processes:
   - **Main CRM Platform** (Term 1, Port 3000):
     ```bash
     npm run dev
     ```
   - **Channel Service Simulator** (Term 2, Port 3001):
     ```bash
     node channel-service/server.js
     ```
5. Open your browser and navigate to `http://localhost:3000`.

### Option B: Production Containerized Run (Docker Compose)
To run the full stack including PostgreSQL, Redis, Standalone Next.js CRM, and the Channel Service:

1. Start all containers:
   ```bash
   docker-compose up --build -d
   ```
2. Run database migrations:
   ```bash
   docker-compose exec crm npx prisma migrate deploy
   ```
3. Populate PostgreSQL data seeds:
   ```bash
   docker-compose exec crm node src/lib/db/seed.js
   ```
4. Access the CRM platform at `http://localhost:3000`.

---

## 🔑 Demo Credentials

To experience the platform immediately:
- **Demo Username**: `demo@shopperflow.ai`
- **Demo Password**: `password123`
*(Available pre-filled on the sign-in screen via the "Use Demo Account Credentials" button).*
#   x e n o c r m  
 #   x e n o c r m  
 #   x e n o c r m  
 