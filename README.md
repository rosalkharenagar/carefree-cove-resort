# Carefree Cove Resort — Reservation Management System

Full-stack Resort Reservation Management System for **Carefree Cove Resort** (Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental, 6100, Philippines), built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **MySQL** (`resort_reservation_db`).

---

## 1. Resort & Payment Configuration
- **Resort Name:** Carefree Cove Resort
- **Location:** Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental, 6100, Philippines
- **Email / Gmail:** `kvaniz1234@gmail.com`
- **Contact Number:** `09649918494`
- **Social Channels:** Facebook (`Carefree Cove Resort`) • Instagram (`Carefree Cove Resort`)
- **Currency:** Philippine Peso (`₱` / `PHP`)
- **Booking Options:** Single (1), Couple (2), Family (3–10), Group (15+ persons)
- **Accommodations:** Single Room, Couple Room, Family Room, Cottage, VIP, Function Hall (15–60 guests)
- **Payments:** GCash & PayMaya (`09649918494` — **Khare Vaniz Rosal**), plus Cash at the resort desk (**30% Reservation Fee** required for all bookings).

---

## 2. Separated Role Dashboards & Accounts

| Role | Portal URL | Access Scope | Login Credentials |
| :--- | :--- | :--- | :--- |
| **Customer** | `/dashboard` | Browse, book, cancel own bookings, upload GCash/PayMaya proof, download receipts. Cannot see `/secretary` or `/admin`. | Register new customer account at `/register` |
| **Secretary** | `/secretary` | Front-desk overview, approve/reject reservations, verify GCash/PayMaya proofs, record Cash reservation fees, view guests/rooms/inquiries. Cannot see `/admin` (Users, Settings, Financial Reports). | `secretary@gmail.com` / `secretary123` |
| **Admin** | `/admin` | Controls everything: all operations plus Accommodations CRUD/pricing, User/Role management, System Settings, Refunds, and PDF/Excel Reports. | `admin@gmail.com` / `admin123` |

---

## 3. Quick Start (Windows + XAMPP + VS Code)

1. **Install Node.js LTS** (`https://nodejs.org` or `winget install OpenJS.NodeJS.LTS`), then reopen your terminal.
2. **Start Apache & MySQL** in XAMPP Control Panel.
3. **Import Database** (`http://localhost/phpmyadmin` or CLI):
   ```powershell
   Get-Content .\database\schema.sql -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root
   Get-Content .\database\seed.sql -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root
   ```
4. **Install Dependencies & Start Servers** (use Command Prompt or `npm.cmd` if PowerShell script policy blocks `npm`):
   ```bat
   :: Terminal 1 (Backend on http://localhost:5000)
   cd backend
   npm install
   npm run dev

   :: Terminal 2 (Frontend on http://localhost:5173)
   cd frontend
   npm install
   npm run dev
   ```
5. Open **`http://localhost:5173`** in your browser and **`http://localhost/phpmyadmin`** to inspect `resort_reservation_db`.
