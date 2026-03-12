# System Design Document
## Friendship Compatibility Test
### Aplikasi Real-Time Quiz Kompatibilitas Pertemanan

---

> **Dokumen Version:** 1.0.0  
> **Status:** Draft — Ready for Review  
> **Framework:** Design Thinking × ISO/IEC 25010  
> **Tanggal:** 2025

---

## Daftar Isi

1. [Executive Summary](#1-executive-summary)
2. [Problem Space](#2-problem-space)
3. [Goals & Success Metrics](#3-goals--success-metrics)
4. [System Overview](#4-system-overview)
5. [User Flow & Experience Design](#5-user-flow--experience-design)
6. [Architecture Design](#6-architecture-design)
7. [Database Design](#7-database-design)
8. [API Design](#8-api-design)
9. [Real-Time Design (WebSocket)](#9-real-time-design-websocket)
10. [Scoring System](#10-scoring-system)
11. [Security Design](#11-security-design)
12. [Performance Design](#12-performance-design)
13. [Reliability & Fault Tolerance](#13-reliability--fault-tolerance)
14. [Frontend Architecture](#14-frontend-architecture)
15. [Infrastructure & Deployment](#15-infrastructure--deployment)
16. [Maintainability & Testing](#16-maintainability--testing)
17. [ISO/IEC 25010 Compliance Matrix](#17-isoiec-25010-compliance-matrix)
18. [Development Roadmap](#18-development-roadmap)
19. [Open Questions & Decisions Log](#19-open-questions--decisions-log)

---

## 1. Executive Summary

**Friendship Compatibility Test** adalah aplikasi web real-time di mana dua orang menjawab pertanyaan yang sama secara paralel dan terpisah, kemudian sistem menghitung dan memvisualisasikan seberapa mirip atau saling kenal mereka.

### Proposisi Nilai Utama

| Untuk Siapa | Masalah yang Dipecahkan | Solusi |
|---|---|---|
| Pengguna 17–25 tahun | Quiz persahabatan yang ada terasa generic dan tidak interaktif | Real-time sync + animated reveal menciptakan momen koneksi yang dramatis |
| Dua teman yang ingin tahu kecocokan | Hasil tidak layak di-share, tidak punya narasi personal | Friendship Archetype dengan visual card siap Instagram Stories |
| Pengguna tanpa akun | Registrasi membuat mereka abandon | Zero-account flow dengan 6-karakter room code |

### Batasan Dokumen Ini

Dokumen ini mencakup desain teknis untuk **versi 1.0 (MVP)** dengan fitur:
- Mode Preferensi (seberapa mirip kalian?)
- Mode Saling Kenal (seberapa kamu tahu temanmu?)
- Real-time sync dua pemain
- Animated reveal dan friendship archetype
- Shareable result card

Fitur yang **tidak termasuk** dalam v1.0: leaderboard, akun pengguna, multi-player (>2), konten buatan pengguna.

---

## 2. Problem Space

### 2.1 User Personas

#### Persona A — "The Initiator" (Nabila, 19 tahun)
```
Konteks  : Mahasiswi, sering jadi yang pertama kirim link ke grup
Motivasi : Bukan sekadar angka — ingin momen sosial dan bahan obrolan
Perilaku : Aktif di Instagram & WhatsApp, berbagi konten setiap hari
Frustrasi: Quiz yang ada terlalu panjang, hasilnya tidak bisa di-screenshot
           dengan indah, dan terasa sama untuk semua orang
```

#### Persona B — "The Reluctant Player" (Rizky, 22 tahun)
```
Konteks  : Tidak akan buka app sendiri, tapi akan ikut jika temannya sudah mulai
Motivasi : Ikut serta karena dipaksa/diajak, bukan karena inisiatif sendiri
Perilaku : Drop off jika setup > 2 langkah atau butuh daftar akun
Frustrasi: Terlalu banyak pertanyaan, loading lama, interface membingungkan
```

#### Persona C — "The Validation Seeker" (Pasangan/Best Friend)
```
Konteks  : Ingin konfirmasi "kita memang cocok/kenal baik"
Motivasi : Validasi emosional, bukan sekadar skor
Perilaku : Main lebih dari sekali, bandingkan hasil dengan teman berbeda
Frustrasi: Hasil yang terlalu generic tidak memberikan insight bermakna
```

### 2.2 Competitive Analysis

| Kompetitor | Kelebihan | Kekurangan |
|---|---|---|
| BFF Friendship Test | Banyak pertanyaan | Tidak real-time, hasil plain text |
| Quizony | UI cukup menarik | Single player, tidak ada elemen sosial |
| Google Forms | Fleksibel | Bukan produk, tidak ada scoring/reveal |
| Kahoot | Real-time excellent | Bukan untuk dua orang, competitive bukan reflective |

**Gap utama di pasar:** Tidak ada produk yang menggabungkan real-time sync dua orang + dramatic reveal + shareable aesthetic result card.

### 2.3 Emotional Journey Map

```
[Menerima Link]     Excited / curious
       ↓
[Input Nama]        Masih antusias (rendah friction)
       ↓
[Baca Pertanyaan]   Engaged / kadang ragu jika pertanyaan klise
       ↓
[Menjawab]          Flow state jika pertanyaan relevan
       ↓
[Menunggu Partner]  ⚠️ DROP OFF ZONE — kebosanan tertinggi
       ↓
[Notif Partner Done] Relief + antisipasi
       ↓
[Animated Reveal]   Puncak emosi: tawa, kaget, "ini bener banget!"
       ↓
[Lihat Archetype]   Makna + resonansi emosional
       ↓
[Share Card]        Kepuasan + loop viral dimulai
```

### 2.4 How Might We (HMW) Questions

1. HMW membuat fase **menunggu partner** menjadi engaging, bukan membosankan?
2. HMW membuat hasil terasa **personal dan spesifik** untuk pasangan ini?
3. HMW mendesain flow **tanpa registrasi** tanpa mengorbankan state recovery?
4. HMW membuat share result menjadi **reflex action** yang terjadi secara natural?
5. HMW membangun **replayability** sehingga user kembali dengan teman berbeda?

---

## 3. Goals & Success Metrics

### 3.1 Product Goals

| Goal | Deskripsi |
|---|---|
| G1 — Core Loop | Dua orang bisa menyelesaikan satu sesi penuh dalam < 5 menit |
| G2 — Retention | User yang selesai sesi mau main lagi dengan teman berbeda |
| G3 — Virality | Hasil yang di-share mengundang pemain baru masuk |
| G4 — Reliability | Sesi tidak pernah hilang karena masalah teknis |

### 3.2 Key Performance Indicators

```
Engagement Metrics:
├── Session Completion Rate        → Target: > 75%
├── Partner Join Rate              → Target: > 60% dari room yang dibuat
├── Time to First Question         → Target: < 60 detik dari buat room
└── Average Session Duration       → Target: 3–5 menit

Virality Metrics:
├── Share Rate (dari yang selesai)  → Target: > 40%
├── K-factor (viral coefficient)    → Target: > 0.5 untuk fase awal
└── Inbound Traffic dari Share      → Monitor via UTM parameters

Technical Metrics:
├── API Response Time (p95)         → Target: < 300ms
├── WebSocket Event Latency (p95)   → Target: < 100ms
├── Session Error Rate              → Target: < 0.1%
└── Uptime                          → Target: 99.5%
```

---

## 4. System Overview

### 4.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                              │
│                                                             │
│   ┌─────────────┐              ┌─────────────┐             │
│   │  Player 1   │              │  Player 2   │             │
│   │  Browser    │              │  Browser    │             │
│   └──────┬──────┘              └──────┬──────┘             │
└──────────┼───────────────────────────┼─────────────────────┘
           │ HTTPS / WSS               │ HTTPS / WSS
┌──────────┼───────────────────────────┼─────────────────────┐
│          │      LOAD BALANCER        │                      │
│          └───────────┬───────────────┘                      │
│                      │ (Sticky Sessions)                     │
│         ┌────────────┴────────────┐                         │
│         │                         │                         │
│  ┌──────▼──────┐         ┌────────▼────┐                   │
│  │  App Server │         │  App Server │  Node.js Cluster  │
│  │  Instance 1 │         │  Instance 2 │                   │
│  └──────┬──────┘         └──────┬──────┘                   │
│         └──────────┬────────────┘                           │
│                    │                                         │
│         ┌──────────┼──────────┐                             │
│         │          │          │                             │
│  ┌──────▼───┐  ┌───▼────┐  ┌─▼──────────┐                 │
│  │  Redis   │  │  Redis │  │  Supabase  │                  │
│  │ Primary  │  │Replica │  │ PostgreSQL │                  │
│  └──────────┘  └────────┘  └────────────┘                  │
│                                                             │
│                    BACKEND LAYER                            │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Technology Stack

#### Backend
| Layer | Teknologi | Justifikasi |
|---|---|---|
| Runtime | Node.js 20 LTS | Non-blocking I/O cocok untuk concurrent WebSocket |
| Framework | Express.js 4.x | Mature, ringan, ekosistem besar |
| Real-time | Socket.io 4.x | Built-in room management, reconnect, fallback |
| Language | TypeScript 5.x | Type safety, refactoring lebih aman |
| Validation | Zod | Runtime type validation untuk input |
| ORM | Prisma | Type-safe DB access, migration management |

#### Data Layer
| Layer | Teknologi | Justifikasi |
|---|---|---|
| Session Store | Redis 7 | In-memory speed, native TTL, pub/sub untuk multi-instance |
| Primary DB | Supabase (PostgreSQL) | Managed, Row Level Security, realtime jika perlu |
| Socket Adapter | @socket.io/redis-adapter | Sinkronisasi event antar instance |

#### Frontend
| Layer | Teknologi | Justifikasi |
|---|---|---|
| Framework | React 18 + Vite | Fast HMR, component-based, ecosystem |
| Styling | Tailwind CSS 3 | Utility-first, responsive by default |
| Animation | Framer Motion | Declarative animation, gesture support |
| State | Zustand | Lightweight, tidak perlu boilerplate Redux |
| HTTP | Axios | Interceptor support, consistent error handling |
| WS Client | socket.io-client | Match dengan server |
| Share Card | html2canvas | Client-side canvas generation |

#### Infrastructure
| Layer | Teknologi | Justifikasi |
|---|---|---|
| Containerization | Docker + Docker Compose | Consistent environments |
| Frontend Hosting | Vercel | CDN global, zero-config deploy |
| Backend Hosting | Railway / Render | Support WebSocket, persistent connections |
| Redis Hosting | Redis Cloud (free tier) | Managed, reliable |
| Monitoring | Sentry + Logtail | Error tracking + structured logging |

---

## 5. User Flow & Experience Design

### 5.1 Complete User Flow

```
═══════════════════════════════════════════════════════════════
PLAYER 1 FLOW
═══════════════════════════════════════════════════════════════

[Landing Page]
    │
    ├── Pilih Mode:
    │   ├── 🎯 Mode Preferensi  → "Seberapa mirip kalian?"
    │   └── 🧠 Mode Saling Kenal → "Seberapa kamu kenal temanmu?"
    │
    ▼
[Setup Screen]
    │── Input nama Player 1 (placeholder: "nama panggilan kamu")
    │── Pilih jumlah soal: 5 / 10 / 15
    │── [Mulai & Buat Link]
    │
    ▼
[Waiting Room]
    │── Tampil: Room Code (mis: FR4END) + link copy
    │── Share via: WhatsApp / Instagram / Copy Link
    │── Status: "Menunggu temanmu join..."
    │── Background: animasi idle yang tidak boring
    │
    ▼ (saat Player 2 join)
[Partner Joined Toast]
    │── "Rizky sudah join! Siap mulai?"
    │── [Mulai Sekarang] → kedua layar mulai bersamaan
    │
    ▼
[Question Screen] ← Kedua player ini secara paralel
    │── Progress bar: "Pertanyaan 3 dari 10"
    │── Pertanyaan + 4 opsi pilihan (atau skala 1–5)
    │── Partner progress indicator (subtle, tidak spoiler)
    │── Auto-advance setelah pilih (tidak perlu tombol next)
    │
    ▼ (setelah semua soal terjawab)
[Waiting for Partner]
    │── Jika partner belum selesai: "Teman kamu sedang di pertanyaan 7..."
    │── Animasi: thinking dots / countdown visual
    │
    ▼ (kedua player selesai)
[Reveal Screen] ← Server trigger bersamaan
    │── Reveal per pertanyaan (satu per satu, animasi)
    │── Hijau + ✓ jika sama, Merah + ✗ jika beda
    │── Running score counter naik secara live
    │
    ▼
[Result Screen]
    │── Besar: Persentase (mis: 78%)
    │── Friendship Archetype + deskripsi + emoji
    │── Breakdown per kategori soal
    │── [Main Lagi] [Share Card] [Ganti Teman]
    │
    ▼
[Share Card]
    └── Preview card visual → [Download] [Share Native] [Copy Link]

═══════════════════════════════════════════════════════════════
PLAYER 2 FLOW (via Link)
═══════════════════════════════════════════════════════════════

[Landing Page dengan Room Code pre-filled]
    │── "Nabila mengundang kamu untuk tes kecocokan!"
    │── Input nama Player 2
    │── [Gabung Sekarang]
    │
    ▼ (bergabung dengan flow yang sama dari Question Screen)
```

### 5.2 Error State Flows

```
Scenario: Room Code Tidak Valid / Expired
→ Halaman: "Link ini sudah kadaluarsa atau tidak valid"
→ CTA: [Buat Sesi Baru] [Minta Link Baru dari Teman]

Scenario: Partner Disconnect di Tengah
→ Toast: "Koneksi teman kamu terputus, menunggu reconnect..."
→ Timer 2 menit → Jika tidak reconnect: [Lanjut Sendiri*] [Batalkan]
   *Lanjut Sendiri: Hasil partial dengan catatan

Scenario: Player Sendiri Disconnect
→ Auto-reconnect Socket.io (3 kali, backoff)
→ State di-recover dari Redis
→ User melanjutkan dari pertanyaan terakhir

Scenario: Browser Tab Ditutup
→ Jawaban tersimpan di localStorage
→ Saat buka kembali: "Lanjutkan sesi yang tadi?"
```

---

## 6. Architecture Design

### 6.1 Backend Module Structure

```
src/
├── app.ts                      ← Express app setup
├── server.ts                   ← HTTP server + Socket.io init
│
├── modules/
│   │
│   ├── session/                ← Core module
│   │   ├── session.controller.ts    (HTTP: create, get, expire)
│   │   ├── session.service.ts       (business logic)
│   │   ├── session.repository.ts    (Redis + DB access)
│   │   ├── session.socket.ts        (WebSocket handlers)
│   │   ├── session.types.ts
│   │   └── session.validation.ts    (Zod schemas)
│   │
│   ├── question/               ← Question bank management
│   │   ├── question.service.ts
│   │   ├── question.repository.ts
│   │   └── question.types.ts
│   │
│   ├── scoring/                ← Isolated, heavily tested
│   │   ├── scoring.engine.ts        (orchestrator)
│   │   ├── strategies/
│   │   │   ├── preference.strategy.ts
│   │   │   └── knowledge.strategy.ts
│   │   ├── archetype.mapper.ts
│   │   └── scoring.types.ts
│   │
│   └── result/                 ← Result persistence
│       ├── result.service.ts
│       └── result.repository.ts
│
├── infrastructure/
│   ├── redis.client.ts         ← Redis connection + helpers
│   ├── supabase.client.ts      ← Supabase connection
│   ├── socket.adapter.ts       ← Socket.io Redis adapter setup
│   └── cache.service.ts        ← Generic cache abstraction
│
└── shared/
    ├── middleware/
    │   ├── error.middleware.ts
    │   ├── rate-limit.middleware.ts
    │   └── correlation-id.middleware.ts
    ├── validators/
    ├── constants/
    │   ├── game.constants.ts    (TTL, limits, defaults)
    │   └── error.codes.ts
    └── utils/
        ├── room-code.generator.ts
        └── logger.ts
```

### 6.2 Frontend Module Structure

```
src/
├── main.tsx
├── App.tsx
│
├── pages/
│   ├── Landing/
│   ├── Setup/
│   ├── WaitingRoom/
│   ├── Questions/
│   ├── WaitingPartner/
│   ├── Reveal/
│   └── Result/
│
├── components/
│   ├── ui/                     ← Generic: Button, Input, Card, Modal
│   ├── game/                   ← Domain: QuestionCard, ProgressBar,
│   │                               PartnerIndicator, AnswerOption
│   └── result/                 ← Domain: ArchetypeCard, ScoreDisplay,
│                                   ShareCard, BreakdownChart
│
├── stores/
│   ├── session.store.ts        ← Zustand: session state
│   ├── game.store.ts           ← Zustand: game progress
│   └── result.store.ts         ← Zustand: result data
│
├── hooks/
│   ├── useSocket.ts            ← WebSocket connection management
│   ├── useSession.ts           ← Session lifecycle
│   ├── useGameFlow.ts          ← Question navigation logic
│   └── useShareCard.ts         ← html2canvas generation
│
├── services/
│   ├── api.service.ts          ← Axios instance + interceptors
│   ├── socket.service.ts       ← Socket.io client wrapper
│   └── storage.service.ts      ← localStorage abstraction
│
└── constants/
    ├── routes.ts
    ├── socket.events.ts        ← Event name constants (shared dengan BE)
    └── archetypes.ts           ← Archetype definitions + copy
```

---

## 7. Database Design

### 7.1 Redis Schema (Session State)

Redis digunakan untuk **volatile session data** dengan TTL otomatis. Semua key menggunakan prefix namespace.

```
Key Pattern                         Type    TTL     Keterangan
─────────────────────────────────────────────────────────────────
session:{roomCode}                  Hash    3600s   Session metadata
session:{roomCode}:players          Hash    3600s   Player info & completion
session:{roomCode}:answers:{pId}    String  3600s   Jawaban player (JSON)
session:{roomCode}:progress:{pId}   String  3600s   Index soal terakhir dijawab
question_bank:{mode}                String  3600s   Cached question set
rooms:active                        Set     —       Set room code aktif (monitor)
```

**Contoh Hash Fields — `session:{roomCode}`:**
```
field           value
─────────────────────────────────────
id              uuid-v4
mode            preference | knowledge
status          waiting | active | completed
question_ids    ["q1","q2","q3",...] (JSON)
created_at      1704067200
expires_at      1704070800
player_count    1 | 2
```

### 7.2 PostgreSQL Schema (Persistent Data)

```sql
-- =====================================================
-- ENUM TYPES
-- =====================================================

CREATE TYPE game_mode AS ENUM ('preference', 'knowledge');
CREATE TYPE session_status AS ENUM ('waiting', 'active', 'completed', 'expired', 'abandoned');
CREATE TYPE question_type AS ENUM ('multiple_choice', 'scale', 'boolean');

-- =====================================================
-- QUESTIONS TABLE
-- Pertanyaan disimpan di DB, di-cache di Redis
-- =====================================================

CREATE TABLE questions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mode         game_mode NOT NULL,
  category     VARCHAR(50) NOT NULL,         -- food, lifestyle, values, fun
  text         TEXT NOT NULL,
  sub_text     TEXT,                          -- opsional: konteks tambahan
  type         question_type DEFAULT 'multiple_choice',
  options      JSONB NOT NULL,
  -- options format: [{"id": "a", "label": "Kopi", "emoji": "☕"}]
  weight       SMALLINT DEFAULT 1,            -- untuk weighted scoring
  is_active    BOOLEAN DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_questions_mode_active ON questions(mode, is_active);

-- =====================================================
-- SESSIONS TABLE
-- Hasil persist setelah sesi selesai
-- =====================================================

CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code     VARCHAR(6) UNIQUE NOT NULL,
  mode          game_mode NOT NULL,
  status        session_status DEFAULT 'waiting',
  question_ids  UUID[] NOT NULL,              -- ordered snapshot soal yang dimainkan
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  completed_at  TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_sessions_room_code ON sessions(room_code);
CREATE INDEX idx_sessions_status ON sessions(status);

-- =====================================================
-- PLAYERS TABLE
-- =====================================================

CREATE TABLE players (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  display_name VARCHAR(50) NOT NULL,
  player_token VARCHAR(64) UNIQUE NOT NULL,   -- UUID v4, untuk reconnect auth
  answers      JSONB,                          -- null sampai submit
  -- answers format: {"q_id": "option_id", ...}
  completed    BOOLEAN DEFAULT false,
  joined_at    TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_players_session_id ON players(session_id);
CREATE INDEX idx_players_token ON players(player_token);

-- =====================================================
-- RESULTS TABLE
-- Hanya skor & archetype — raw answers TIDAK disimpan
-- =====================================================

CREATE TABLE results (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id       UUID UNIQUE NOT NULL REFERENCES sessions(id),
  score            SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
  archetype        VARCHAR(50) NOT NULL,
  breakdown        JSONB NOT NULL,
  -- breakdown: {"category": {"match": 3, "total": 4}, ...}
  shared           BOOLEAN DEFAULT false,
  share_count      INTEGER DEFAULT 0,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ANALYTICS TABLE (aggregate, no PII)
-- =====================================================

CREATE TABLE daily_stats (
  date              DATE PRIMARY KEY,
  sessions_created  INTEGER DEFAULT 0,
  sessions_completed INTEGER DEFAULT 0,
  total_players     INTEGER DEFAULT 0,
  share_count       INTEGER DEFAULT 0,
  avg_score         NUMERIC(4,1)
);
```

### 7.3 Data Lifecycle

```
Sesi Dibuat
    │
    ├── Redis: session data (TTL 1 jam)
    │          player data
    │          answers (setelah submit)
    │
    ├── PostgreSQL: sessions record (status: waiting)
    │
    ▼ Sesi Selesai
    │
    ├── Redis: data tetap ada sampai TTL habis (untuk reconnect)
    │
    ├── PostgreSQL: sessions (status: completed)
    │              players (completed: true)
    │              results (skor + archetype, tanpa raw answers)
    │
    ▼ TTL Redis Habis (1 jam)
    │
    └── Redis: data terhapus otomatis
               Raw answers hilang selamanya (privacy by design)
```

---

## 8. API Design

### 8.1 REST Endpoints

Base URL: `https://api.friendshiptest.app/v1`

```
METHOD  ENDPOINT                        DESKRIPSI
────────────────────────────────────────────────────────────────────
POST    /sessions                       Buat sesi baru (Player 1)
GET     /sessions/:roomCode             Get session info (untuk join)
POST    /sessions/:roomCode/join        Join sesi (Player 2)
GET     /sessions/:roomCode/questions   Get daftar pertanyaan sesi
POST    /sessions/:roomCode/answers     Submit semua jawaban
GET     /sessions/:roomCode/result      Get hasil (setelah kedua selesai)
POST    /sessions/:roomCode/share       Tandai sesi sebagai shared
DELETE  /sessions/:roomCode             Hapus sesi (opsional user request)

GET     /health                         Health check
GET     /questions/categories           List kategori pertanyaan (untuk UI)
```

### 8.2 Request & Response Schemas

#### POST /sessions — Buat Sesi Baru
```json
// Request
{
  "playerName": "Nabila",
  "mode": "preference",
  "questionCount": 10
}

// Response 201
{
  "sessionId": "uuid",
  "roomCode": "FR4END",
  "shareLink": "https://friendshiptest.app/join/FR4END",
  "playerToken": "uuid-v4",
  "expiresAt": "2025-01-01T13:00:00Z"
}

// Error: 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "playerName harus antara 1-50 karakter",
    "field": "playerName"
  }
}
```

#### POST /sessions/:roomCode/join — Join Sesi
```json
// Request
{
  "playerName": "Rizky"
}

// Response 200
{
  "sessionId": "uuid",
  "playerId": "uuid",
  "playerToken": "uuid-v4",
  "partnerName": "Nabila",
  "mode": "preference"
}

// Error: 404 Room tidak ditemukan
// Error: 409 Room sudah penuh
// Error: 410 Room sudah expired
```

#### POST /sessions/:roomCode/answers — Submit Jawaban
```json
// Request (Header: X-Player-Token: uuid-v4)
{
  "answers": {
    "question-uuid-1": "option-a",
    "question-uuid-2": "option-c",
    "question-uuid-3": "option-b"
  }
}

// Response 200
{
  "status": "submitted",
  "waitingForPartner": true
}

// Response 200 (jika partner sudah submit duluan)
{
  "status": "both_completed",
  "waitingForPartner": false
  // Result dikirim via WebSocket, bukan sini
}
```

#### GET /sessions/:roomCode/result — Get Hasil
```json
// Response 200
{
  "score": 78,
  "archetype": {
    "id": "dynamic_duo",
    "name": "Dynamic Duo",
    "emoji": "🎯",
    "description": "Kompak di hal yang penting, beda di hal kecil yang justru bikin seru.",
    "detailDescription": "Kalian punya fondasi yang kuat..."
  },
  "breakdown": [
    {
      "questionId": "uuid",
      "questionText": "Pilih satu: kopi atau teh?",
      "player1Answer": { "id": "a", "label": "Kopi", "emoji": "☕" },
      "player2Answer": { "id": "a", "label": "Kopi", "emoji": "☕" },
      "isMatch": true,
      "points": 10
    }
  ],
  "players": {
    "player1": "Nabila",
    "player2": "Rizky"
  }
}
```

### 8.3 Error Codes

```
CODE                    HTTP    Deskripsi
─────────────────────────────────────────────────────────
VALIDATION_ERROR        400     Input tidak valid
ROOM_NOT_FOUND          404     Room code tidak ada
ROOM_FULL               409     Room sudah ada 2 pemain
ROOM_EXPIRED            410     Room melewati TTL
ALREADY_SUBMITTED       409     Player sudah submit jawaban
RESULT_NOT_READY        202     Menunggu partner submit
UNAUTHORIZED            401     Player token tidak valid
RATE_LIMIT_EXCEEDED     429     Terlalu banyak request
INTERNAL_ERROR          500     Server error
```

---

## 9. Real-Time Design (WebSocket)

### 9.1 Socket.io Room Model

```
Socket.io Namespace: /game

Setiap sesi = satu Socket.io Room dengan nama = roomCode
Player 1 dan Player 2 ada di room yang sama

socket.join(roomCode)
socket.to(roomCode).emit(event, data)   ← ke semua kecuali sender
io.to(roomCode).emit(event, data)       ← ke semua termasuk sender
```

### 9.2 Event Specification

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CLIENT → SERVER Events
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Event: join_room
Payload: { roomCode: string, playerToken: string }
Trigger: Setelah player sukses join via REST API
Action:  - Validasi token
         - socket.join(roomCode)
         - Update Redis: player online status
         - Broadcast partner_joined ke room

Event: player_ready
Payload: { roomCode: string, playerToken: string }
Trigger: Player 1 klik "Mulai" setelah partner join
Action:  - Cek apakah kedua player ready
         - Jika ya: broadcast game_started ke room

Event: answer_progress
Payload: { roomCode: string, playerToken: string, questionIndex: number }
Trigger: Setiap player menjawab satu pertanyaan
Action:  - Update Redis progress
         - Emit partner_progress ke partner (bukan sender)

Event: disconnect
Payload: — (otomatis dari Socket.io)
Action:  - Update Redis: player offline
         - Broadcast partner_disconnected ke room
         - Set reconnect window timer (2 menit)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SERVER → CLIENT Events
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Event: partner_joined
Payload: { partnerName: string }
Trigger: Player 2 berhasil join room
Target:  Player 1 saja

Event: game_started
Payload: { startedAt: string }
Trigger: Kedua player ready
Target:  Seluruh room

Event: partner_progress
Payload: { completedQuestions: number, totalQuestions: number }
Trigger: Partner menjawab pertanyaan
Target:  Player yang lain

Event: partner_disconnected
Payload: { reconnectWindowSeconds: number }
Trigger: Partner socket disconnect
Target:  Player yang masih terhubung

Event: partner_reconnected
Payload: { partnerName: string }
Trigger: Partner berhasil reconnect
Target:  Player yang menunggu

Event: result_ready
Payload: { score, archetype, breakdown, players }
Trigger: Kedua player submit jawaban
Target:  Seluruh room
Note:    Dikirim bersamaan ke kedua player

Event: session_expired
Payload: { reason: "partner_timeout" | "idle_timeout" }
Trigger: Partner tidak reconnect dalam window
Target:  Player yang masih terhubung

Event: error
Payload: { code: string, message: string }
Trigger: Server-side error
Target:  Player yang bersangkutan
```

### 9.3 WebSocket State Machine

```
                    ┌─────────────┐
                    │   IDLE      │ ← Socket connected, belum join room
                    └──────┬──────┘
                           │ join_room
                    ┌──────▼──────┐
                    │  IN_ROOM    │ ← Satu player, menunggu partner
                    └──────┬──────┘
                           │ partner_joined
                    ┌──────▼──────┐
                    │  READY      │ ← Dua player, belum mulai
                    └──────┬──────┘
                           │ player_ready (kedua)
                    ┌──────▼──────┐
                    │  IN_GAME    │ ← Sedang menjawab pertanyaan
                    └──────┬──────┘
               ┌───────────┴───────────┐
               │                       │
       ┌───────▼──────┐        ┌───────▼──────┐
       │  WAITING_    │        │  PARTNER_    │
       │  PARTNER     │        │  WAITING_ME  │
       └───────┬──────┘        └───────┬──────┘
               └───────────┬───────────┘
                           │ result_ready
                    ┌──────▼──────┐
                    │  COMPLETED  │ ← Lihat hasil
                    └─────────────┘
```

---

## 10. Scoring System

### 10.1 Scoring Architecture

```typescript
// Interface — semua strategy harus implement ini
interface IScoringStrategy {
  calculate(
    answers1: AnswerMap,
    answers2: AnswerMap,
    questions: Question[]
  ): ScoringResult
}

type AnswerMap = Record<string, string>  // questionId → optionId

interface ScoringResult {
  rawScore: number       // 0–100
  breakdown: QuestionResult[]
}
```

### 10.2 Mode Preferensi — Preference Strategy

```typescript
// Algoritma: bandingkan jawaban dua player untuk pertanyaan yang sama
// Tiap soal bernilai 10 poin, partial match untuk soal skala

class PreferenceStrategy implements IScoringStrategy {
  calculate(answers1, answers2, questions): ScoringResult {
    let totalPoints = 0
    let maxPoints = 0
    const breakdown: QuestionResult[] = []

    for (const question of questions) {
      const weight = question.weight ?? 1
      const maxForQ = 10 * weight
      maxPoints += maxForQ

      const a1 = answers1[question.id]
      const a2 = answers2[question.id]

      let points = 0
      if (question.type === 'multiple_choice') {
        points = a1 === a2 ? maxForQ : 0

      } else if (question.type === 'scale') {
        // Skala 1–5: semakin dekat semakin banyak poin
        const diff = Math.abs(Number(a1) - Number(a2))
        const partialPoints = [10, 8, 5, 2, 0]
        points = (partialPoints[diff] ?? 0) * weight

      } else if (question.type === 'boolean') {
        points = a1 === a2 ? maxForQ : 0
      }

      totalPoints += points
      breakdown.push({
        questionId: question.id,
        isMatch: a1 === a2,
        points,
        maxPoints: maxForQ
      })
    }

    return {
      rawScore: Math.round((totalPoints / maxPoints) * 100),
      breakdown
    }
  }
}
```

### 10.3 Mode Saling Kenal — Knowledge Strategy

```typescript
// Algoritma: Player B menebak jawaban Player A
// Player A adalah "subjek", Player B adalah "penebak"

class KnowledgeStrategy implements IScoringStrategy {
  calculate(subjectAnswers, guesserAnswers, questions): ScoringResult {
    let correct = 0
    const breakdown: QuestionResult[] = []

    for (const question of questions) {
      const actual = subjectAnswers[question.id]
      const guessed = guesserAnswers[question.id]
      const isCorrect = actual === guessed

      if (isCorrect) correct++

      breakdown.push({
        questionId: question.id,
        isMatch: isCorrect,
        points: isCorrect ? 10 : 0,
        maxPoints: 10,
        actualAnswer: actual,    // jawaban asli subjek
        guessedAnswer: guessed   // tebakan guesser
      })
    }

    return {
      rawScore: Math.round((correct / questions.length) * 100),
      breakdown
    }
  }
}
```

### 10.4 Archetype Mapping

```typescript
// Config-driven — mudah diubah tanpa deploy ulang
// Disimpan di DB sebagai JSON, di-cache di Redis

const ARCHETYPES = [
  {
    id: "twin_flames",
    minScore: 90,
    maxScore: 100,
    name: "Twin Flames",
    emoji: "👯",
    shortDesc: "Satu frekuensi, satu pikiran.",
    longDesc: "Kalian pikiran satu frekuensi. Jarang ada miskomunikasi, sering selesaikan kalimat satu sama lain. Hati-hati: terlalu mirip bisa bikin zona nyaman yang terlalu nyaman.",
    color: "#8B5CF6"
  },
  {
    id: "dynamic_duo",
    minScore: 75,
    maxScore: 89,
    name: "Dynamic Duo",
    emoji: "🎯",
    shortDesc: "Kompak yang penting, seru yang lainnya.",
    longDesc: "Kompak di hal yang penting, berbeda di hal kecil yang justru bikin hubungan kalian dinamis dan tidak membosankan.",
    color: "#3B82F6"
  },
  {
    id: "yin_yang",
    minScore: 55,
    maxScore: 74,
    name: "Yin & Yang",
    emoji: "🌗",
    shortDesc: "Perbedaan kalian adalah kekuatan.",
    longDesc: "Kalian saling melengkapi. Di mana satu lemah, yang lain kuat. Persahabatan kalian punya kedalaman justru karena perbedaan.",
    color: "#10B981"
  },
  {
    id: "plot_twist",
    minScore: 35,
    maxScore: 54,
    name: "Plot Twist Friends",
    emoji: "🎲",
    shortDesc: "Penuh kejutan, tidak pernah bisa ditebak.",
    longDesc: "Hubungan kalian seperti novel yang tidak bisa ditebak plotnya. Setiap interaksi membawa perspektif baru. Tidak pernah membosankan.",
    color: "#F59E0B"
  },
  {
    id: "chaos_theory",
    minScore: 0,
    maxScore: 34,
    name: "Chaos Theory",
    emoji: "🔥",
    shortDesc: "Entah kenapa masih berteman. Dan itu indah.",
    longDesc: "Di atas kertas kalian tidak seharusnya cocok. Tapi di dunia nyata, itulah yang membuat persahabatan ini unik dan tidak tergantikan.",
    color: "#EF4444"
  }
]

function mapScoreToArchetype(score: number): Archetype {
  return ARCHETYPES.find(a => score >= a.minScore && score <= a.maxScore)!
}
```

---

## 11. Security Design

### 11.1 Authentication & Authorization

```
Model: Stateless Token Auth (tanpa akun pengguna)

Player Token:
├── Format     : UUID v4 (122 bit entropy)
├── Generated  : Server-side saat create/join session
├── Storage    : Client → sessionStorage (tidak persist setelah tab tutup)
├── Transmitted: Header X-Player-Token untuk REST, payload untuk Socket
├── Validated  : Setiap request yang butuh identity player
└── Lifecycle  : Berlaku selama session TTL (1 jam)

Room Code:
├── Format     : 6 karakter UPPERCASE alphanumeric (A-Z, 0-9)
├── Entropy    : 36^6 ≈ 2.1 miliar kombinasi
├── Generated  : Crypto-random (bukan Math.random)
├── Collision  : Cek Redis sebelum confirm — regenerate jika collision
└── TTL        : 1 jam, tidak reusable

// Implementasi crypto-secure room code
import { randomBytes } from 'crypto'

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // hindari 0,O,I,1
  const bytes = randomBytes(6)
  return Array.from(bytes)
    .map(b => chars[b % chars.length])
    .join('')
}
```

### 11.2 Input Validation & Sanitization

```typescript
// Zod schemas untuk semua input
import { z } from 'zod'

const CreateSessionSchema = z.object({
  playerName: z.string()
    .min(1, "Nama tidak boleh kosong")
    .max(50, "Nama maksimal 50 karakter")
    .regex(/^[a-zA-Z0-9\s\u00C0-\u024F\u4E00-\u9FFF]+$/, "Nama mengandung karakter tidak valid")
    .transform(s => s.trim()),
  mode: z.enum(['preference', 'knowledge']),
  questionCount: z.number().int().min(5).max(15).default(10)
})

const SubmitAnswersSchema = z.object({
  answers: z.record(
    z.string().uuid(),                    // key: questionId
    z.string().min(1).max(10)             // value: optionId
  ).refine(
    answers => Object.keys(answers).length >= 5,
    "Minimal 5 pertanyaan harus dijawab"
  )
})
```

### 11.3 Rate Limiting Strategy

```
Endpoint                      | Limit          | Window  | Per
──────────────────────────────────────────────────────────────
POST /sessions                | 5 requests     | 1 menit | IP
POST /sessions/:code/join     | 10 requests    | 1 menit | IP
POST /sessions/:code/answers  | 3 requests     | 1 menit | Player Token
GET  /sessions/:code          | 30 requests    | 1 menit | IP
WebSocket events (any)        | 100 events     | 1 menit | Socket ID
```

### 11.4 Anti-Cheat Measures

```
Threat: Player lihat jawaban partner sebelum submit
Mitigasi:
├── Server TIDAK pernah kirim jawaban partner sampai keduanya submit
├── API /answers hanya mengembalikan jawaban player sendiri
└── WebSocket result_ready event hanya dikirim setelah kedua player selesai

Threat: Manipulasi skor di client
Mitigasi:
├── Scoring 100% server-side
├── Client hanya kirim raw answers, tidak pernah kirim skor
└── Result response di-sign dengan HMAC untuk verifikasi integrity

Threat: Join room orang lain
Mitigasi:
├── Room code adalah rahasia bersama antara dua teman
├── Tidak ada fitur "join random room"
└── Setelah dua player bergabung, room locked (reject join ke-3)
```

### 11.5 Privacy Design

```
Prinsip: Privacy by Design & Default

Data yang DIKUMPULKAN:
├── Nama panggilan (tidak perlu nama asli)
├── Jawaban quiz (temporary, TTL 1 jam)
├── Skor & archetype (persistent, anonymous)
└── IP address (rate limiting only, tidak disimpan)

Data yang TIDAK DIKUMPULKAN:
├── Email atau nomor telepon
├── Account/profile permanen
├── Lokasi
├── Device fingerprint
└── Riwayat sesi jangka panjang

Retention Policy:
├── Raw answers    → Hapus otomatis setelah 1 jam (Redis TTL)
├── Session data   → Hapus setelah 24 jam
├── Aggregate stats → Permanent (no PII)
└── Player names   → Hapus setelah sesi expired
```

---

## 12. Performance Design

### 12.1 Performance Budget

```
Operasi                      | Target (p50) | Target (p95) | SLA Break
─────────────────────────────────────────────────────────────────────
Halaman pertama load          | < 1.5s LCP   | < 2.5s LCP  | > 4s
Generate room code            | < 50ms       | < 150ms     | > 500ms
Load pertanyaan               | < 100ms      | < 300ms     | > 1s
WebSocket handshake           | < 100ms      | < 300ms     | > 1s
Partner joined notification   | < 30ms       | < 100ms     | > 500ms
Submit answers                | < 200ms      | < 500ms     | > 2s
Scoring computation           | < 20ms       | < 50ms      | > 200ms
Result delivery (WS)          | < 50ms       | < 150ms     | > 1s
Share card generation         | < 1s         | < 2.5s      | > 5s
```

### 12.2 Caching Strategy

```
Layer 1 — Browser Cache
├── Static assets (JS/CSS/fonts): Cache-Control: max-age=31536000, immutable
├── Question bank: Cache in React Query dengan staleTime: 1 jam
└── Result page: no-cache (dynamic per session)

Layer 2 — Redis Cache
├── Question bank per mode: TTL 1 jam
│   Key: question_bank:{mode}:{count}
│   Invalidation: saat admin update pertanyaan
│
├── Archetype config: TTL 24 jam
│   Key: archetypes:all
│   Invalidation: saat admin update archetype
│
└── Active session data: TTL 1 jam (operational, bukan cache)

Layer 3 — DB Query Optimization
├── Index: questions(mode, is_active)
├── Index: sessions(room_code)
├── Prepared statements via Prisma
└── Connection pooling (Supabase built-in)
```

### 12.3 WebSocket Performance

```typescript
// Optimasi: jangan kirim event terlalu sering
// Throttle progress update ke maksimal 1x per 500ms per player

const progressThrottle = new Map<string, NodeJS.Timeout>()

socket.on('answer_progress', ({ roomCode, playerToken, questionIndex }) => {
  const key = `${roomCode}:${playerToken}`

  if (progressThrottle.has(key)) return  // throttle

  progressThrottle.set(key, setTimeout(() => {
    progressThrottle.delete(key)
  }, 500))

  socket.to(roomCode).emit('partner_progress', {
    completedQuestions: questionIndex + 1,
    totalQuestions: session.questionCount
  })
})
```

### 12.4 Frontend Performance

```
Code Splitting:
├── Lazy load halaman Reveal dan Result (paling berat)
├── html2canvas: dynamic import hanya saat user klik "Share"
└── Framer Motion: import hanya komponen yang dipakai

Bundle Size Target:
├── Initial bundle    : < 150KB gzipped
├── Reveal chunk      : < 80KB gzipped
├── html2canvas chunk : < 100KB gzipped (load on demand)
└── Total (all pages) : < 500KB gzipped

Image Optimization:
├── Emoji: CSS text atau Twemoji SVG (bukan PNG)
├── Background: WebP + AVIF dengan fallback
└── Share card: generated canvas, tidak ada gambar statis
```

---

## 13. Reliability & Fault Tolerance

### 13.1 Failure Scenarios & Mitigations

```
Scenario 1: Player 1 refresh browser saat mengisi jawaban
────────────────────────────────────────────────────────
Dampak   : Progress hilang, frustasi user
Mitigasi :
  - Auto-save setiap jawaban ke localStorage
  - Saat load: cek localStorage untuk roomCode + playerToken
  - Tampil modal: "Lanjutkan sesi yang tadi?" [Lanjut] [Baru]
  - Reconnect ke Socket.io dengan playerToken lama
  - Server kirim progress state dari Redis
Recovery : Seamless, user tidak kehilangan progress

Scenario 2: Partner disconnect tiba-tiba
────────────────────────────────────────────────────────
Dampak   : Player aktif terjebak menunggu
Mitigasi :
  - Broadcast partner_disconnected event
  - Tampil: "Koneksi temanmu terputus, menunggu reconnect..."
  - Countdown timer: 2 menit
  - Jika reconnect dalam window: broadcast partner_reconnected
  - Jika tidak reconnect: opsi abandon sesi
Recovery : Jika reconnect → lanjut normal
           Jika tidak → user bisa keluar dengan clean state

Scenario 3: Redis crash/restart
────────────────────────────────────────────────────────
Dampak   : Semua session state hilang
Mitigasi :
  - Redis Sentinel untuk automatic failover
  - Session metadata juga di-persist ke PostgreSQL (saat create)
  - Jika Redis tidak tersedia: fallback ke DB-only mode
    (lebih lambat, tapi masih bisa berjalan)
  - Circuit breaker: jika Redis error > 5x/detik → switch mode
Recovery : Redis recovery < 5 menit dengan Sentinel

Scenario 4: Database (Supabase) unreachable
────────────────────────────────────────────────────────
Dampak   : Hasil tidak tersimpan, new sessions gagal
Mitigasi :
  - Session creation tetap berjalan via Redis only
  - Results di-queue di Redis dengan flag "pending_persist"
  - Background worker retry DB write setiap 30 detik
  - Health check endpoint mendeteksi dan alert
Recovery : Hasil tidak hilang, akan di-persist saat DB kembali

Scenario 5: Node.js server crash
────────────────────────────────────────────────────────
Dampak   : Semua koneksi putus
Mitigasi :
  - PM2 auto-restart dengan max-restarts limit
  - Socket.io client auto-reconnect (5x, exponential backoff)
  - State di-recover dari Redis oleh instance baru
  - Load balancer health check remove instance yang down
Recovery : < 5 detik dengan reconnect otomatis
```

### 13.2 Graceful Degradation

```
Level 1 — Fully Operational
  Semua fitur berjalan normal

Level 2 — Redis Degraded
  - Sesi baru masih bisa dibuat (DB-only, lebih lambat)
  - Existing sessions kehilangan state (recovery partial)
  - Share card masih bisa di-generate

Level 3 — Database Degraded
  - Sesi baru masih bisa dibuat (Redis-only)
  - Hasil tidak persistent (hilang setelah 1 jam)
  - User dikasih warning: "Hasilmu tidak akan tersimpan"

Level 4 — WebSocket Degraded
  - Fallback ke HTTP polling (Socket.io otomatis)
  - Pengalaman lebih lambat tapi tetap bisa bermain
  - Progress update lebih jarang (setiap 2 detik)
```

### 13.3 Health Check & Monitoring

```typescript
// GET /health endpoint
app.get('/health', async (req, res) => {
  const checks = await Promise.allSettled([
    redis.ping(),
    supabase.from('questions').select('count').limit(1),
    checkSocketConnections()
  ])

  const status = {
    status: checks.every(c => c.status === 'fulfilled') ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      redis: checks[0].status === 'fulfilled' ? 'up' : 'down',
      database: checks[1].status === 'fulfilled' ? 'up' : 'down',
      websocket: checks[2].status === 'fulfilled' ? 'up' : 'down'
    },
    metrics: {
      activeSessions: await getActiveSessionCount(),
      activeConnections: io.engine.clientsCount
    }
  }

  res.status(status.status === 'healthy' ? 200 : 503).json(status)
})
```

---

## 14. Frontend Architecture

### 14.1 State Management

```typescript
// session.store.ts — Zustand store
interface SessionState {
  // Data
  sessionId: string | null
  roomCode: string | null
  playerToken: string | null
  playerId: string | null
  playerName: string | null
  partnerName: string | null
  mode: GameMode | null

  // Status
  sessionStatus: SessionStatus
  socketStatus: 'connecting' | 'connected' | 'disconnected' | 'error'

  // Actions
  createSession: (name: string, mode: GameMode) => Promise<void>
  joinSession: (roomCode: string, name: string) => Promise<void>
  resetSession: () => void
}

// game.store.ts — Game flow state
interface GameState {
  questions: Question[]
  currentIndex: number
  answers: AnswerMap
  partnerProgress: number

  answerQuestion: (questionId: string, optionId: string) => void
  setPartnerProgress: (progress: number) => void
  canSubmit: () => boolean
}

// result.store.ts — Result data
interface ResultState {
  score: number | null
  archetype: Archetype | null
  breakdown: QuestionResult[]
  players: { player1: string; player2: string }

  setResult: (result: GameResult) => void
}
```

### 14.2 Socket Hook

```typescript
// hooks/useSocket.ts
export function useSocket() {
  const socketRef = useRef<Socket | null>(null)
  const { playerToken, roomCode } = useSessionStore()
  const { setPartnerProgress } = useGameStore()
  const { setResult } = useResultStore()

  useEffect(() => {
    if (!playerToken || !roomCode) return

    const socket = io('/game', {
      auth: { token: playerToken },
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    })

    socket.on('connect', () => {
      socket.emit('join_room', { roomCode, playerToken })
    })

    socket.on('partner_progress', ({ completedQuestions, totalQuestions }) => {
      setPartnerProgress(completedQuestions)
    })

    socket.on('result_ready', (result) => {
      setResult(result)
      navigate('/result')
    })

    socket.on('partner_disconnected', ({ reconnectWindowSeconds }) => {
      showPartnerDisconnectedToast(reconnectWindowSeconds)
    })

    socketRef.current = socket

    return () => {
      socket.disconnect()
    }
  }, [playerToken, roomCode])

  return socketRef.current
}
```

### 14.3 Animated Reveal Component

```typescript
// components/result/AnimatedReveal.tsx
// Reveal setiap jawaban satu per satu dengan Framer Motion

export function AnimatedReveal({ breakdown }: { breakdown: QuestionResult[] }) {
  const [revealedCount, setRevealedCount] = useState(0)
  const [displayScore, setDisplayScore] = useState(0)

  useEffect(() => {
    if (revealedCount >= breakdown.length) return

    const timer = setTimeout(() => {
      setRevealedCount(c => c + 1)
      // Animasi skor naik
      const newScore = Math.round(
        breakdown.slice(0, revealedCount + 1)
          .reduce((sum, q) => sum + q.points, 0) /
        breakdown.reduce((sum, q) => sum + q.maxPoints, 0) * 100
      )
      setDisplayScore(newScore)
    }, 800) // 800ms per pertanyaan

    return () => clearTimeout(timer)
  }, [revealedCount])

  return (
    <div>
      {/* Animated score counter */}
      <motion.div
        key={displayScore}
        initial={{ scale: 1.2 }}
        animate={{ scale: 1 }}
        className="text-6xl font-bold"
      >
        {displayScore}%
      </motion.div>

      {/* Question cards reveal */}
      <AnimatePresence>
        {breakdown.slice(0, revealedCount).map((q, i) => (
          <motion.div
            key={q.questionId}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className={`rounded-xl p-4 ${q.isMatch ? 'bg-green-50' : 'bg-red-50'}`}
          >
            <span>{q.isMatch ? '✅' : '❌'}</span>
            {q.isMatch && <ConfettiBurst />}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
```

---

## 15. Infrastructure & Deployment

### 15.1 Environment Configuration

```bash
# .env.example — semua secrets di-abstract ke environment variable

# Server
NODE_ENV=production
PORT=3001
ALLOWED_ORIGINS=https://friendshiptest.app,https://www.friendshiptest.app

# Database
DATABASE_URL=postgresql://user:pass@host:5432/friendship_test

# Redis
REDIS_URL=redis://default:password@host:6379
REDIS_TTL_SESSION=3600          # 1 jam dalam detik
REDIS_TTL_QUESTION_CACHE=3600

# Security
SOCKET_JWT_SECRET=your-secret-here
HMAC_SECRET=your-hmac-secret
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Game Config
MAX_QUESTION_COUNT=15
MIN_QUESTION_COUNT=5
DEFAULT_QUESTION_COUNT=10
PARTNER_RECONNECT_WINDOW_SECONDS=120

# Monitoring
SENTRY_DSN=https://...
LOGTAIL_TOKEN=...
```

### 15.2 Docker Configuration

```yaml
# docker-compose.yml
version: '3.9'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
      target: production
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - REDIS_URL=redis://redis:6379
      - DATABASE_URL=${DATABASE_URL}
    depends_on:
      redis:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  redis_data:
```

```dockerfile
# Dockerfile — Multi-stage build
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM base AS builder
RUN npm ci
COPY . .
RUN npm run build

FROM base AS production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
EXPOSE 3001
CMD ["node", "dist/server.js"]
```

### 15.3 CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run type-check
      - run: npm run lint
      - run: npm run test:unit
      - run: npm run test:integration

  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-args: '--prod'

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Railway
        run: railway up --service backend
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

---

## 16. Maintainability & Testing

### 16.1 Testing Strategy

```
Testing Pyramid:

                    ┌──────────────┐
                    │   E2E (10%)  │  ← Playwright: full user flow
                    ├──────────────┤
                    │Integration   │  ← Supertest + Socket.io client
                    │   (20%)      │     API endpoints + WS events
                    ├──────────────┤
                    │  Unit (70%)  │  ← Jest: pure functions
                    └──────────────┘     Scoring, validators, utils
```

#### Unit Test Examples
```typescript
// scoring.engine.test.ts
describe('PreferenceStrategy', () => {
  const strategy = new PreferenceStrategy()

  it('returns 100% when all answers match', () => {
    const answers = { q1: 'a', q2: 'b', q3: 'c' }
    const result = strategy.calculate(answers, answers, mockQuestions)
    expect(result.rawScore).toBe(100)
  })

  it('returns 0% when no answers match', () => {
    const answers1 = { q1: 'a', q2: 'b', q3: 'c' }
    const answers2 = { q1: 'b', q2: 'c', q3: 'a' }
    const result = strategy.calculate(answers1, answers2, mockQuestions)
    expect(result.rawScore).toBe(0)
  })

  it('applies partial scoring for scale questions', () => {
    // Score 3 vs Score 4 = diff 1 = 8 points dari 10
    ...
  })
})

describe('ArchetypeMapper', () => {
  it('maps boundary scores correctly', () => {
    expect(mapScoreToArchetype(89).id).toBe('dynamic_duo')
    expect(mapScoreToArchetype(90).id).toBe('twin_flames')
  })
})
```

#### Integration Test Examples
```typescript
// session.integration.test.ts
describe('Session Flow', () => {
  it('completes full two-player session', async () => {
    // 1. Player 1 creates session
    const createRes = await request(app)
      .post('/v1/sessions')
      .send({ playerName: 'Nabila', mode: 'preference', questionCount: 5 })
    expect(createRes.status).toBe(201)
    const { roomCode, playerToken: p1Token } = createRes.body

    // 2. Player 2 joins
    const joinRes = await request(app)
      .post(`/v1/sessions/${roomCode}/join`)
      .send({ playerName: 'Rizky' })
    expect(joinRes.status).toBe(200)
    const { playerToken: p2Token } = joinRes.body

    // 3. Load questions
    const qRes = await request(app)
      .get(`/v1/sessions/${roomCode}/questions`)
    const questionIds = qRes.body.questions.map(q => q.id)

    // 4. Both players submit answers
    const answers = Object.fromEntries(questionIds.map(id => [id, 'a']))
    await submitAnswers(roomCode, p1Token, answers)
    const resultTrigger = await submitAnswers(roomCode, p2Token, answers)
    expect(resultTrigger.body.status).toBe('both_completed')

    // 5. Get result
    const resultRes = await request(app)
      .get(`/v1/sessions/${roomCode}/result`)
    expect(resultRes.body.score).toBe(100)
    expect(resultRes.body.archetype.id).toBe('twin_flames')
  })
})
```

### 16.2 Code Quality Standards

```
Linting & Formatting:
├── ESLint + TypeScript ESLint rules
├── Prettier untuk formatting
├── Husky pre-commit hook: lint + test:unit
└── Commitlint: conventional commits

Coverage Requirements:
├── Unit tests     : > 80% coverage untuk scoring, session, validators
├── Integration    : semua happy path + critical error paths
└── E2E            : full create → join → play → result → share flow

Documentation:
├── JSDoc untuk semua public functions
├── README dengan setup instructions
├── Architecture Decision Records (ADR) untuk keputusan besar
└── Postman/Bruno collection untuk semua API endpoints
```

---

## 17. ISO/IEC 25010 Compliance Matrix

| Karakteristik | Sub-Karakteristik | Target | Implementasi | Verifikasi |
|---|---|---|---|---|
| **Functional Suitability** | Completeness | 100% P0 features | Feature checklist | QA sign-off |
| | Correctness | Zero incorrect scores | Unit tests scoring | 100% branch coverage |
| | Appropriateness | No redundant features | Design review | User testing |
| **Performance Efficiency** | Time Behaviour | p95 < 300ms API | Load testing | k6 benchmark |
| | Resource Utilisation | < 256MB Redis | Resource monitoring | Grafana alerts |
| | Capacity | 1000 concurrent sessions | Load test | k6 stress test |
| **Compatibility** | Co-existence | Chrome/Safari/Firefox | Cross-browser test | BrowserStack |
| | Interoperability | WA/IG/Twitter share | Manual test | Share flow test |
| **Usability** | Recognisability | < 10s to understand flow | User testing | 5-user test |
| | Learnability | No tutorial needed | Design review | First-use observation |
| | Operability | All states handled | Error state matrix | QA checklist |
| | Error Protection | No dead ends | Flow diagram | Error path testing |
| | Accessibility | WCAG 2.1 AA | Axe audit | Automated + manual |
| **Reliability** | Maturity | < 0.1% error rate | Error monitoring | Sentry dashboard |
| | Availability | 99.5% uptime | Health monitoring | Uptime robot |
| | Fault Tolerance | Graceful degradation | Chaos testing | Failure simulation |
| | Recoverability | < 5s reconnect | Reconnect testing | Manual disconnect test |
| **Security** | Confidentiality | No data leak | Security review | OWASP checklist |
| | Integrity | No score manipulation | Penetration test | API abuse testing |
| | Non-repudiation | Audit log | Logging setup | Log review |
| | Authenticity | Token validation | Auth testing | Token abuse test |
| **Maintainability** | Modularity | Independent modules | Code review | Coupling metrics |
| | Reusability | Shared components | Component audit | Storybook review |
| | Analysability | Structured logging | Log review | Error trace test |
| | Modifiability | Config-driven | Change simulation | Add question test |
| | Testability | > 80% coverage | CI coverage | Coverage report |
| **Portability** | Adaptability | Docker deploy | Deploy test | Staging environment |
| | Installability | < 10 min setup | README test | Fresh install test |
| | Replaceability | Repository pattern | Code review | Mock DB swap test |

---

## 18. Development Roadmap

### Phase 1 — Foundation (Minggu 1–2)
**Goal:** Infrastruktur berjalan, dua orang bisa mengisi pertanyaan

```
[ ] Setup project (monorepo: backend + frontend)
[ ] Docker Compose development environment
[ ] Database migration (Prisma schema)
[ ] Redis connection + session management
[ ] REST API: create session, join session
[ ] Question bank: seed 30 pertanyaan mode preferensi
[ ] Basic frontend: Landing, Setup, WaitingRoom
[ ] Socket.io: join_room, partner_joined events
[ ] CI/CD pipeline (GitHub Actions)
```

### Phase 2 — Core Loop (Minggu 3–4)
**Goal:** Sesi penuh bisa diselesaikan, skor muncul

```
[ ] Question screen dengan progress bar
[ ] Auto-save answers ke localStorage
[ ] Submit answers API + Socket event
[ ] Scoring engine (preference strategy)
[ ] Archetype mapping
[ ] Basic result screen (tanpa animasi)
[ ] Partner progress indicator (live)
[ ] Error handling: disconnect, expired room
```

### Phase 3 — Experience Polish (Minggu 5–6)
**Goal:** Animated reveal, hasil yang layak di-share

```
[ ] Animated reveal screen (Framer Motion)
[ ] Confetti burst untuk match
[ ] Running score counter animation
[ ] Result screen dengan archetype detail
[ ] Share card generator (html2canvas)
[ ] Web Share API + fallback download
[ ] Mode Saling Kenal (knowledge strategy)
[ ] Accessibility audit + fixes
```

### Phase 4 — Reliability & Scale (Minggu 7–8)
**Goal:** Production-ready, monitoring aktif

```
[ ] Redis Sentinel / Redis Cloud setup
[ ] Socket.io Redis Adapter (multi-instance)
[ ] Comprehensive error handling + retry logic
[ ] Sentry error tracking integration
[ ] Structured logging (Logtail)
[ ] Health monitoring dashboard
[ ] Load testing dengan k6 (target: 500 concurrent sessions)
[ ] Security audit (OWASP checklist)
[ ] Cross-browser + mobile device testing
[ ] Performance profiling + optimization
```

### Post-Launch Backlog (v1.1+)
```
[ ] Analytics dashboard (admin)
[ ] Question categories pilihan user
[ ] "Main Lagi" dengan soal berbeda (replayability)
[ ] Leaderboard teman (opt-in)
[ ] Notifikasi "temanmu mengundang kamu" (jika install PWA)
[ ] Multiple language support (EN/ID)
[ ] PWA support (installable)
```

---

## 19. Open Questions & Decisions Log

### Open Questions

| # | Pertanyaan | Impact | Deadline |
|---|---|---|---|
| OQ-1 | Apakah skor ditampilkan ke kedua player secara bersamaan, atau dibuka satu per satu bergantian? | UX reveal moment | Sebelum Phase 3 |
| OQ-2 | Berapa minimum pertanyaan yang harus dijawab jika partner disconnect? | Scoring completeness | Sebelum Phase 2 |
| OQ-3 | Apakah perlu leaderboard "teman terkompak"? (butuh persistent identity) | Privacy vs engagement | Post-launch |
| OQ-4 | Background musik/sound effect? | Engagement vs annoyance | Phase 3 |

### Architecture Decision Records (ADR)

**ADR-001: Socket.io vs WebSocket Native**
- **Keputusan:** Socket.io
- **Alasan:** Built-in room management, reconnect otomatis, fallback ke long-polling, development speed lebih tinggi
- **Trade-off:** Overhead library (~45KB), sedikit lebih lambat dari bare WebSocket
- **Status:** Ditetapkan

**ADR-002: Redis untuk Session State**
- **Keputusan:** Redis dengan TTL, bukan session di memori proses
- **Alasan:** Multi-instance support, survive server restart, TTL otomatis, atomic operations
- **Trade-off:** External dependency, latency jaringan ke Redis
- **Status:** Ditetapkan

**ADR-003: Scoring Server-Side Only**
- **Keputusan:** Semua kalkulasi skor di server
- **Alasan:** Keamanan (anti-cheat), konsistensi, single source of truth
- **Trade-off:** Tidak bisa kalkulasi preview offline
- **Status:** Ditetapkan

**ADR-004: No User Accounts untuk v1.0**
- **Keputusan:** Stateless token, tanpa registrasi
- **Alasan:** Barrier to entry minimum, privacy, development speed, sesuai dengan use case ephemeral
- **Trade-off:** Tidak ada history, tidak ada fitur sosial jangka panjang
- **Status:** Ditetapkan — review untuk v2.0

**ADR-005: Raw Answers Tidak Disimpan Permanen**
- **Keputusan:** Hanya skor & archetype yang persist ke database
- **Alasan:** Privacy by design, raw answers sensitif, tidak ada kebutuhan bisnis untuk menyimpannya
- **Trade-off:** Tidak bisa audit jawaban individual setelah sesi selesai
- **Status:** Ditetapkan

---

*Dokumen ini adalah living document dan akan diperbarui seiring perkembangan project.*

*Last Updated: 2025 | Version 1.0.0*