# EazyEats

Skip the Queue. Enjoy Your Break.

## Problem Statement

During college breaks, large numbers of students rush to campus food shops simultaneously. Long queues cause students to waste their limited break time and create overcrowding. Vendors also struggle to process a large number of simultaneous orders efficiently.

## Solution

EazyEats solves this problem through a campus food pre-ordering and pickup platform. Students can browse campus food shops, select food items, place an order in advance, track preparation status, and collect the order when it is ready without standing in a traditional queue.

## Project Status

**EazyEats is a functional full-stack MVP/prototype.** 
It is designed to demonstrate a complete campus food ordering workflow and is not currently deployed for real-world campus transactions.

## Features

### Student
- Registration/login
- Browse food shops
- Browse menus
- Cart
- Checkout
- Order tracking
- Order history

### Vendor
- Vendor login
- View incoming orders
- Accept orders
- Start preparation
- Mark orders ready

## Technology Stack

**Frontend:**
- React
- Vite
- Tailwind CSS
- React Router
- Context API

**Backend:**
- Node.js
- Express.js
- JSON Web Tokens (JWT)

**Database:**
- MongoDB
- Mongoose

## Architecture

The system uses a decoupled client/server architecture:

```mermaid
graph TD
    User(Student / Vendor / Admin)
    Frontend[React Frontend]
    Backend[Express Backend REST API]
    Database[(MongoDB)]

    User -->|Interacts with UI| Frontend
    Frontend -->|HTTP Requests| Backend
    Backend -->|Mongoose Queries| Database
```

## Database Models

- **User**: Stores authentication credentials, profiles, and roles (STUDENT, VENDOR, ADMIN).
- **College**: Represents campus locations.
- **Shop**: Belongs to a Vendor and a College. Tracks availability and estimated preparation time.
- **MenuItem**: Food items belonging to a Shop, including pricing and category data.
- **Order**: Tracks the cart items, total price, customer details, and the live lifecycle status of the food.

## Order Lifecycle

1. **PLACED**: Order submitted by student.
2. **ACCEPTED**: Vendor confirms they can fulfill the order.
3. **PREPARING**: Vendor starts cooking/preparing.
4. **READY**: Order is ready for pickup.

## Security

- **JWT Authentication**: Token-based secure access.
- **Role-based Authorization**: Separate routes and logic for Students, Vendors, and Admins.
- **Restricted Public Registration**: All public sign-ups are strictly forced to the STUDENT role to prevent privilege escalation.
- **Server-side Order Price Calculation**: Client-supplied prices are completely ignored; totals are strictly recalculated against the database `MenuItem` price.
- **Environment-based Secrets**: No hardcoded API keys or secrets in the repository.
- **Server-side Validation**: Strict validation for quantities, relationships, and item existence.

## API Overview

- `POST /api/auth/register` - Create new student account
- `POST /api/auth/login` - Authenticate user and receive JWT
- `GET /api/shops` - Retrieve list of active shops
- `GET /api/shops/:shopId/menu` - Retrieve a shop's menu items
- `POST /api/orders` - Place a new order
- `GET /api/orders/:id` - Retrieve a specific order details
- `GET /api/orders/my-orders` - Retrieve logged-in student's orders
- `GET /api/orders/vendor` - Retrieve incoming vendor orders
- `PUT /api/orders/:id/status` - Update an order's status (Vendor only)

## Installation

### Prerequisites
- Node.js (v18+)
- A MongoDB Atlas connection string

### 1. Clone Repository
```bash
git clone <your-repository-url>
cd EazyEats
```

### 2. Install Dependencies
```bash
npm install
npm run client -- install
npm run server -- install
```

### 3. Environment Setup
Copy the example environment file to a functional `.env` file:
```bash
cp .env.example .env
```
Update the `.env` file with your connection strings and secrets. Do not commit this file.

### 4. Seed Demo Data
Populate the database with a Demo College, real-world shops, extensive menus, and Demo Accounts:
```bash
npm run seed
```

### 5. Start Application
Start both the React client and Express server concurrently:
```bash
npm start
```
- Client runs on: `http://localhost:5173`
- Server runs on: `http://localhost:5000`

## Demo Credentials

After running the seed script, you can log in with these intentionally seeded DEMO accounts:
- **Student:** `student@lpu.in` / `123456`
- **Vendor:** `vendor1@lpu.in` / `123456`
- **Admin:** `admin@lpu.in` / `123456`

## Screenshots

### Landing Page
![Landing Page](docs/screenshots/landing.png)

### How It Works
![How It Works](docs/screenshots/how-it-works.png)

### Student & Vendor Registration
![Registration](docs/screenshots/register.png)

### Campus Food Outlets
![Food Courts](docs/screenshots/shops.png)

### Live Order Tracking
![Order Tracking](docs/screenshots/order-tracking.png)

## Future Improvements

- **FUTURE:** UPI / Payment Gateway Integration
- **FUTURE:** Push Notifications for order status changes
- **FUTURE:** AI-based queue and preparation time prediction
- **FUTURE:** Real-time WebSockets instead of short polling for order updates
