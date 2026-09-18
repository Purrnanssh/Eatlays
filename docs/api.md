# API Documentation

This document outlines the major REST API endpoints available in the EazyEats backend.

## Authentication

### `POST /api/auth/register`
Creates a new student account.
- **Auth Required:** No
- **Request Body:** `{ name, email, password, collegeId, gender, age }`
- **Response:** `201 Created` with JWT token and user details. (Role is strictly forced to `STUDENT`).

### `POST /api/auth/login`
Authenticates an existing user (Student, Vendor, or Admin).
- **Auth Required:** No
- **Request Body:** `{ email, password }`
- **Response:** `200 OK` with JWT token and user details.

## Shops & Menus

### `GET /api/shops`
Retrieves a list of all active shops.
- **Auth Required:** Yes (Valid JWT)
- **Response:** `200 OK` with an array of Shop objects.

### `GET /api/shops/:shopId/menu`
Retrieves all menu items for a specific shop.
- **Auth Required:** Yes (Valid JWT)
- **Response:** `200 OK` with an array of MenuItem objects.

## Orders (Student)

### `POST /api/orders`
Places a new food order. The server completely ignores client-supplied pricing and calculates the total based on the database price of each MenuItem.
- **Auth Required:** Yes
- **Role Required:** `STUDENT`
- **Request Body:** `{ shopId, items: [{ menuItemId, quantity }], orderType, paymentMethod }`
- **Response:** `201 Created` with the newly created Order object including the generated `orderNumber`.

### `GET /api/orders/my-orders`
Retrieves all orders placed by the currently logged-in student.
- **Auth Required:** Yes
- **Response:** `200 OK` with an array of Order objects.

### `GET /api/orders/:id`
Retrieves details for a specific order. If a student makes the request, they can only view their own orders.
- **Auth Required:** Yes
- **Response:** `200 OK` with the detailed Order object.

## Orders (Vendor)

### `GET /api/orders/vendor`
Retrieves incoming orders destined for the vendor's dashboard.
- **Auth Required:** Yes
- **Role Required:** `VENDOR`
- **Response:** `200 OK` with an array of incoming and active Order objects.

### `PUT /api/orders/:id/status`
Updates the status of an existing order (`ACCEPTED`, `PREPARING`, `READY`).
- **Auth Required:** Yes
- **Role Required:** `VENDOR`
- **Request Body:** `{ status, estimatedPickupTime }`
- **Response:** `200 OK` with the updated Order object.
