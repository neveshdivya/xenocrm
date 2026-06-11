# 🚀 ShopperFlow AI

> **AI-Native Shopper Engagement Platform**
>
> *HubSpot + Segment + CleverTap + ChatGPT for Modern Consumer Brands*

ShopperFlow AI is an AI-first CRM and customer engagement platform that helps brands intelligently identify the right shoppers, generate personalized messaging, launch campaigns across multiple channels, and measure performance in real time.

Instead of manually creating audience segments and campaign content, marketers simply describe a business goal, and ShopperFlow AI handles the rest.

---

## ✨ Key Features

### 🧠 AI Campaign Copilot

Convert business objectives into fully deployable campaigns.

Example Prompt:

```text
Bring back high-spenders who haven't ordered in 90 days
```

The AI automatically:

* Interprets customer intent
* Builds audience segments
* Explains campaign strategy
* Recommends the best communication channel
* Generates personalized copy
* Launches campaigns with one click

---

### 🎯 Intelligent Audience Segmentation

Create segments using:

* Purchase history
* Lifetime value
* Product preferences
* Customer demographics
* Order frequency
* Recency of purchases

Segments are stored as reusable rule-based JSON definitions.

---

### 📢 Multi-Channel Campaign Delivery

Support for:

* WhatsApp
* SMS
* Email
* RCS Messaging

A dedicated Channel Service simulates message delivery and callback events.

---

### 📊 Real-Time Analytics Dashboard

Track campaign performance through:

* Sent
* Delivered
* Opened
* Clicked
* Converted

Visualize customer funnels and engagement metrics in real time.

---

## 🏗️ System Architecture

```text
               +----------------------------------------+
               |         Next.js Frontend UI            |
               |   TailwindCSS + Framer Motion          |
               +-------------------+--------------------+
                                   |
                                   v
               +-------------------+--------------------+
               |        CRM Backend API Layer           |
               |         (Next.js API Routes)           |
               +----------+-----------------+-----------+
                          |                 |
                          v                 v
               +----------+----+     +------+-----------+
               | PostgreSQL     |     | BullMQ / Redis |
               | Prisma ORM     |     | Job Queue      |
               +----------+----+     +------+-----------+
                          |                 |
                          |                 v
                          |          +------+-----------+
                          |          | Background Worker|
                          |          +------+-----------+
                          |                 |
                          |                 v
                          |          +------+-----------+
                          +--------->| Channel Service  |
                                     | Delivery Engine  |
                                     +------------------+
```

---

## 🛠️ Tech Stack

### Frontend

* Next.js 15
* React
* Tailwind CSS
* Framer Motion

### Backend

* Next.js API Routes
* Node.js

### Database

* PostgreSQL
* Prisma ORM

### Queue & Processing

* BullMQ
* Redis

### Authentication

* JWT Authentication

### AI Layer

* OpenAI / LLM Integration
* Intent Parsing
* Campaign Generation
* Copywriting Assistant

---

## 📂 Project Structure

```text
shopperflow-ai/
│
├── channel-service/
│   ├── Dockerfile
│   └── server.js
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── globals.css
│   │   ├── layout.js
│   │   └── page.js
│   │
│   ├── components/
│   │   ├── Auth.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Customers.jsx
│   │   ├── Segments.jsx
│   │   └── Campaigns.jsx
│   │
│   └── lib/
│       ├── auth.js
│       ├── db/
│       ├── repositories/
│       ├── services/
│       └── queue/
│
├── Dockerfile
├── docker-compose.yml
├── prisma.config.ts
└── package.json
```

---

## 🗄️ Database Design

### User

Stores marketer accounts.

| Field    | Description     |
| -------- | --------------- |
| Name     | User name       |
| Email    | Login email     |
| Password | Hashed password |
| Role     | Access level    |

### Customer

Stores shopper profiles and behavioral data.

* Demographics
* Purchase history
* Customer preferences
* Acquisition channels
* Lifetime value

### Order

Stores transaction records:

* Revenue
* Purchase date
* Product category
* Product details

### Segment

Stores audience rules as nested JSON structures.

### Campaign

Stores campaign metadata and performance metrics.

### CampaignEventLog

Tracks delivery callbacks and engagement events.

---

## 🤖 AI Campaign Copilot Workflow

```text
Business Goal
      │
      ▼
Intent Understanding
      │
      ▼
Audience Rule Generation
      │
      ▼
Strategic Reasoning
      │
      ▼
Channel Recommendation
      │
      ▼
Copy Generation
      │
      ▼
Campaign Deployment
```

### Example

Input:

```text
VIP offer for beauty shoppers
```

AI Output:

**Audience Rules**

```json
{
  "combinator": "AND",
  "rules": [
    {
      "field": "lifetimeValue",
      "operator": ">",
      "value": 10000
    },
    {
      "field": "preferences",
      "operator": "contains",
      "value": "Beauty"
    }
  ]
}
```

**Recommended Channel**

```text
WhatsApp
```

**Generated Message**

```text
Hi {name},

As one of our valued beauty customers, enjoy exclusive VIP savings on your next purchase.

Shop now and unlock your reward.
```

---

## 📈 Scalability Strategy

### Current Scale (1K – 100K Customers)

* PostgreSQL
* Single Redis instance
* BullMQ queues
* Fast rule execution

### Mid Scale (1M Customers)

* Read replicas
* Query optimization
* Indexed customer attributes
* Database-level segment execution

### Enterprise Scale (10M+ Customers)

* ClickHouse / Snowflake
* Apache Kafka
* Distributed worker clusters
* Event streaming architecture
* Rate-limited messaging infrastructure

---

## 🚀 Local Development

### Option 1 — Zero Configuration Mode

The application automatically falls back to:

* Local JSON Database
* In-Memory Queue

Perfect for quick demos and evaluation.

```bash
npm install

npm run build

node src/lib/db/seed.js

npm run dev
```

Run Channel Service separately:

```bash
node channel-service/server.js
```

Open:

```text
http://localhost:3000
```

---

## 🐳 Docker Deployment

### Start Services

```bash
docker-compose up --build -d
```

### Run Migrations

```bash
docker-compose exec crm npx prisma migrate deploy
```

### Seed Database

```bash
docker-compose exec crm node src/lib/db/seed.js
```

Access:

```text
http://localhost:3000
```

---

## 🔑 Demo Credentials

```text
Email:    demo@shopperflow.ai
Password: password123
```

A demo login button is available on the authentication screen for instant access.

---

## 🎯 Why ShopperFlow AI?

✅ AI-Native CRM Experience

✅ Natural Language Audience Creation

✅ Multi-Channel Campaign Delivery

✅ Automated Copy Generation

✅ Real-Time Campaign Analytics

✅ Enterprise Scalability Path

✅ Zero-Dependency Local Development

---

## 📄 License

This project was built as part of an AI-driven full-stack engineering assessment and demonstrates modern CRM architecture, customer segmentation, campaign orchestration, and AI-powered marketing automation.
