# CivicPulse Technical Architecture

## 1. Tech Stack
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, Lucide Icons.
- **Backend**: Next.js API Routes (Server Actions for mutations).
- **Database**: PostgreSQL with Prisma ORM.
- **Auth**: NextAuth.js.
- **Maps**: Leaflet + OpenStreetMap.
- **AI**: OpenAI API (or local simulation if key is missing) for classification.
- **Storage**: Local/S3-compatible (Cloudinary/Uploadcare for easy integration).

## 2. Data Model (High Level)
- **User**: ID, Name, Email, Role (CITIZEN, STAFF, ADMIN).
- **Report**: ID, Title, Description, ImageURL, Lat, Lng, Status, Urgency, Category, CitizenID.
- **Task**: ID, ReportID, StaffID, AssignedAt, CompletedAt, ResolutionImageURL.

## 3. Security
- RBAC (Role Based Access Control) middleware.
- Input validation with Zod.
- Secure file uploads.
