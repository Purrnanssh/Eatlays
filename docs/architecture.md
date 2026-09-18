# Architecture Documentation

EazyEats is designed around a traditional Monorepo client-server architecture. This document outlines the core components and data flow of the application.

## Overview

The application is split into two distinct decoupled projects within a single repository:
1. **Client (Frontend):** A React Single Page Application (SPA).
2. **Server (Backend):** A Node.js/Express.js RESTful API.

```mermaid
graph TD
    Client[React SPA Client]
    API[Express REST API]
    DB[(MongoDB Atlas)]

    Client <-->|JSON over HTTP| API
    API <-->|Mongoose ODM| DB
```

## Frontend Architecture

Located in the `/client` directory, the frontend provides the user interface for all roles (Students and Vendors).

- **Framework:** React 19 + Vite for rapid development and optimized builds.
- **Styling:** Tailwind CSS for utility-first responsive styling without heavy stylesheets.
- **Routing:** React Router v7 handles client-side navigation.
- **State Management:** React Context API (`AuthContext`, `CartContext`) manages global state across the application without the overhead of Redux.
- **Data Fetching:** Axios is used for making HTTP requests to the backend API, utilizing short polling for real-time order tracking updates.

## Backend Architecture

Located in the `/server` directory, the backend handles business logic, security, and data persistence.

- **Framework:** Node.js with Express.js to provide robust routing and middleware capabilities.
- **Database Interaction:** Mongoose Object Data Modeling (ODM) library is used to define schemas and interface with MongoDB.
- **Controllers:** Business logic is compartmentalized into controllers (`authController`, `orderController`, etc.) keeping route files clean.
- **Middleware:** Custom middleware functions are used to intercept requests for tasks like token verification (`protect`) and role verification (`authorizeVendor`).

## Authentication & Security

- **JSON Web Tokens (JWT):** Upon successful login, the server issues a JWT. The client stores this token and attaches it as a Bearer token in the Authorization header of subsequent requests.
- **Role-Based Access Control (RBAC):** The `User` model includes a `role` field (`STUDENT`, `VENDOR`, `ADMIN`). Protected backend routes explicitly check this role before allowing data modification or retrieval.
- **Price Security:** The client never dictates the final price of an order. The backend strictly recalculates order totals by fetching the definitive price directly from the `MenuItem` database schema.

## Order Lifecycle

The system utilizes a linear state machine for order statuses:

1. **PLACED:** The order has been submitted by the student and successfully logged in the database.
2. **ACCEPTED:** The vendor has seen the incoming order on their dashboard and clicked 'Accept'.
3. **PREPARING:** The vendor indicates the kitchen has started preparing the food.
4. **READY:** The vendor clicks 'Mark Ready', signaling the student to come to the physical shop location for pickup.
