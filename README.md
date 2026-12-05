# eNap — Property Renting Web App

Web aplikasi sewa penginapan dengan perbandingan harga berdasarkan tanggal.

Project ini memakai arsitektur terpisah antara **Frontend** dan **Backend** sesuai ketentuan Tech Stack:

| Layer | Technology | Folder |
|---|---|---|
| **Frontend** | Next.js + TypeScript + Tailwind CSS | `frontend/` |
| **Backend** | Node.js + Express + TypeScript (`routes -> controllers -> services`) | `backend/` |
| **ORM & Database** | Prisma ORM + Neon PostgreSQL | `backend/prisma/` |
| **Version Control** | Git + GitHub | - |

---

## Struktur Folder Project

```text
eNap/
├─ backend/                       # Server Express + TypeScript (Port 8000)
│  ├─ prisma/
│  │  ├─ schema.prisma            # Schema database (Neon PostgreSQL)
│  │  └─ migrations/              # Riwayat perubahan struktur database
│  ├─ src/
│  │  ├─ index.ts                 # Titik masuk aplikasi Express
│  │  ├─ lib/prisma.ts            # Prisma Client (koneksi database)
│  │  ├─ routes/                  # Definisi endpoint Express Router
│  │  ├─ controllers/             # Menerima request & mengirim response
│  │  ├─ services/                # Logika bisnis & query Prisma
│  │  └─ middlewares/             # Proteksi login/role & error handler
│  └─ .env.example                # Template variabel environment backend
│
└─ frontend/                      # Aplikasi Next.js (Port 3000)
   ├─ app/                        # Halaman UI (App Router)
   ├─ public/                     # Gambar & aset statis
   ├─ next.config.ts              # Proxy rewrites /api/* -> Backend Express (:8000)
   └─ .env.example                # Template variabel environment frontend
```

## Endpoint yang Tersedia

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/health` | Cek backend berjalan |
| GET | `/api/db-check` | Cek koneksi ke database |