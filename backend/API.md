# BIZFLOW REST API DOCUMENTATION

This document details all REST API endpoints for **BIZFLOW**, including authentication, authorization rules, request payloads, response bodies, and error codes.

---

## 🔒 Base URL & Authentication

- **Base URL**: `http://localhost:5000/api`
- **Authentication**: Bearer Token in `Authorization` header
  ```http
  Authorization: Bearer <JWT_TOKEN>
  ```
- **Roles**:
  - `admin`: Full system access, financial analytics, reports, employee salaries, audit logs, settings.
  - `staff`: Bookings, services, orders, assigned tasks, notifications, customers.
  - `customer`: Self bookings, own invoices, own payments, catalogue.

---

## 1. Authentication & Profile (`/api/auth`)

### `POST /api/auth/register`
- **Access**: Public
- **Body**:
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "securepassword123",
    "role": "customer"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "message": "Registration successful",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": { "_id": "...", "name": "John Doe", "email": "john@example.com", "role": "customer" }
  }
  ```

### `POST /api/auth/login`
- **Access**: Public
- **Body**:
  ```json
  { "email": "admin@example.test", "password": "<your-password>" }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": { "_id": "...", "name": "Morgan Demo", "email": "admin@example.test", "role": "admin" }
  }
  ```

### `GET /api/auth/me`
- **Access**: Protected (All authenticated)
- **Response `200 OK`**: Current user profile document.

### `PUT /api/auth/profile`
- **Access**: Protected
- **Body**: `{ "name": "New Name", "phone": "9876543210" }`

### `PUT /api/auth/change-password`
- **Access**: Protected
- **Body**: `{ "currentPassword": "<current-password>", "newPassword": "<new-password>" }`

---

## 2. Global Search (`/api/search`)

### `GET /api/search?q=:keyword`
- **Access**: Protected
- **Query Params**: `q` (minimum 2 characters)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "results": {
      "customers": [{ "_id": "...", "name": "Amit Verma", "email": "amit.verma@email.com", "phone": "9871234560" }],
      "employees": [{ "_id": "...", "name": "Riya Sharma", "position": "Senior Business Consultant" }],
      "services": [{ "_id": "...", "name": "Strategic Business Consulting", "price": 6000 }],
      "bookings": [{ "_id": "...", "customer": { "name": "Amit Verma" }, "service": { "name": "Consulting" }, "status": "completed" }],
      "orders": [{ "_id": "...", "orderNumber": "ORD-0001", "totalAmount": 9000 }],
      "invoices": [{ "_id": "...", "invoiceNumber": "INV-0001", "total": 7080, "paymentStatus": "paid" }]
    },
    "totalCount": 6
  }
  ```

---

## 3. Executive Dashboard (`/api/dashboard`)

### `GET /api/dashboard/stats`
- **Access**: Admin, Staff
- **Query Params**: `range` (today | yesterday | thisWeek | lastWeek | thisMonth | lastMonth | thisQuarter | thisYear | custom), `startDate`, `endDate`
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "stats": {
      "totalRevenue": 242000,
      "totalExpenses": 182000,
      "netProfit": 60000,
      "totalCustomers": 10,
      "totalEmployees": 5,
      "totalBookings": 30,
      "pendingPayments": 42000,
      "completedOrders": 24,
      "financial": {
        "paidInvoicesCount": 15,
        "paidInvoicesAmount": 185000,
        "pendingInvoicesCount": 3,
        "pendingInvoicesAmount": 38500,
        "overdueInvoicesCount": 2,
        "overdueInvoicesAmount": 29000
      }
    }
  }
  ```

### `GET /api/dashboard/revenue?period=monthly|weekly`
- **Response `200 OK`**: Aggregated monthly/weekly revenue and expense series.

### `GET /api/dashboard/bookings`
- **Response `200 OK`**: Bookings grouped by status (`pending`, `confirmed`, `in-progress`, `completed`, `cancelled`) and new customers per month.

### `GET /api/dashboard/recent`
- **Response `200 OK`**: Recent bookings, recent transactions, top 5 popular services, employee workload.

---

## 4. Customer Management (`/api/customers`)

### `GET /api/customers`
- **Access**: Admin, Staff
- **Query Params**: `search`, `status`, `page`, `limit`, `sortBy`, `sortOrder`
- **Response `200 OK`**: Paginated customer list (soft-deleted records automatically filtered out).

### `GET /api/customers/:id` (Customer 360)
- **Access**: Admin, Staff
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "customer": { "_id": "...", "name": "Amit Verma", "email": "amit.verma@email.com" },
    "bookings": [...],
    "invoices": [...],
    "payments": [...],
    "orders": [...],
    "stats": {
      "totalSpending": 35400,
      "outstanding": 0,
      "totalBookings": 4,
      "completedBookings": 4,
      "cancelledBookings": 0,
      "averageTransactionValue": 8850
    },
    "timeline": [
      { "id": "...", "type": "payment", "title": "Payment Received: ₹7,080", "date": "..." },
      { "id": "...", "type": "invoice", "title": "Invoice Generated: INV-0001", "date": "..." }
    ]
  }
  ```

### `POST /api/customers`
- **Access**: Admin, Staff
- **Body**: `{ "name": "...", "email": "...", "phone": "...", "address": "...", "city": "...", "state": "..." }`

### `PUT /api/customers/:id`
- **Access**: Admin, Staff

### `DELETE /api/customers/:id`
- **Access**: Admin
- **Behavior**: Safe Soft Delete (`isDeleted: true`, `deletedAt: timestamp`).

---

## 5. Employee Directory & Performance (`/api/employees`)

### `GET /api/employees`
- **Access**: Admin, Staff

### `GET /api/employees/:id`
- **Access**: Admin, Staff
- **Response `200 OK`**:
  - Employee profile
  - Assigned bookings & tasks
  - Performance Analytics: `completionRate`, `totalRevenue`, `completedBookings`, `pendingBookings`, `completedTasks`.

### `POST /api/employees` | `PUT /api/employees/:id` | `DELETE /api/employees/:id`
- **Access**: Admin only

---

## 6. Services Catalogue (`/api/services`)

### `GET /api/services`
- **Access**: All authenticated
- **Query Params**: `search`, `category`, `status`

### `POST /api/services` | `PUT /api/services/:id` | `DELETE /api/services/:id`
- **Access**: Admin only

---

## 7. Bookings & Appointments (`/api/bookings`)

### `GET /api/bookings`
- **Access**: Admin, Staff
- **Query Params**: `status`, `employee`, `service`, `startDate`, `endDate`, `page`, `limit`

### `POST /api/bookings`
- **Access**: Admin, Staff, Customer
- **Business Integrity Validations**:
  - Customer must exist and not be soft deleted.
  - Service must exist and be `status: active`.
  - Assigned employee must exist and be `status: active`.
- **Body**:
  ```json
  {
    "customer": "6abc...",
    "service": "6abc...",
    "employee": "6abc...",
    "date": "2026-10-15",
    "time": "14:00",
    "price": 6000,
    "notes": "Kickoff call"
  }
  ```

### `PUT /api/bookings/:id`
- **Access**: Admin, Staff
- **Behavior**: Notifies user upon status changes (`completed`, `confirmed`, `cancelled`).

### `DELETE /api/bookings/:id`
- **Access**: Admin (Soft delete)

---

## 8. Invoicing & PDF Generation (`/api/invoices`)

### `GET /api/invoices`
- **Access**: Admin, Staff, Customer (customers scoped to their own documents)

### `POST /api/invoices`
- **Access**: Admin, Staff
- **Backend Enforced Financial Math**:
  - Subtotal = sum of `quantity * price`
  - Tax Amount = `(subtotal * taxRate) / 100`
  - Total = `subtotal + taxAmount - discount`
- **Body**:
  ```json
  {
    "customer": "6abc...",
    "dueDate": "2026-11-01",
    "items": [
      { "description": "Consulting Services", "quantity": 2, "price": 5000 }
    ],
    "taxRate": 18,
    "discount": 500
  }
  ```

### `GET /api/invoices/:id/pdf`
- **Access**: Admin, Staff, Customer
- **Response**: Binary PDF stream (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="INV-XXXX.pdf"`).

---

## 9. Payments & Reconciliation (`/api/payments`)

### `GET /api/payments`
- **Access**: Admin, Staff, Customer
- **Response `200 OK`**: List of payment receipts + summary (`totalReceived`, `totalPending`, `totalRefunded`).

### `POST /api/payments`
- **Access**: Admin, Staff
- **Business Integrity Validations**:
  - Invoice must exist and not be soft deleted.
  - Payment amount cannot exceed outstanding invoice balance (`total - paidAmount`).
  - Automatically updates `invoice.paidAmount` and updates `invoice.paymentStatus` (`paid` if fully settled).

---

## 10. Audit Logs (`/api/audit-logs`)

### `GET /api/audit-logs`
- **Access**: Admin only
- **Query Params**: `module`, `action`, `search`, `page`, `limit`
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "logs": [
      {
        "_id": "...",
        "user": { "_id": "...", "name": "Atharva Admin", "role": "admin" },
        "action": "PAYMENT_RECORDED",
        "module": "payment",
        "description": "Recorded payment of ₹7,080 via UPI for INV-0001",
        "createdAt": "..."
      }
    ],
    "pagination": { "total": 15, "page": 1, "pages": 1, "limit": 15 }
  }
  ```

---

## 11. Reports & Analytics (`/api/reports`)

- `GET /api/reports/revenue?startDate=&endDate=`
- `GET /api/reports/expenses?startDate=&endDate=`
- `GET /api/reports/profit?startDate=&endDate=`
- `GET /api/reports/bookings?startDate=&endDate=`
- `GET /api/reports/customers?startDate=&endDate=`

---

## 12. Standard Error Responses

| Code | Meaning | Example Payload |
|---|---|---|
| `400` | Validation / Business Integrity Error | `{ "success": false, "message": "Payment amount exceeds outstanding balance" }` |
| `401` | Unauthorized / Expired JWT | `{ "success": false, "message": "Not authorized, token failed" }` |
| `403` | Forbidden / Insufficient Role | `{ "success": false, "message": "User role 'staff' is not authorized to access this route" }` |
| `404` | Resource Not Found | `{ "success": false, "message": "Customer not found" }` |
| `429` | Rate Limit Exceeded | `{ "success": false, "message": "Too many requests from this IP, please try again later." }` |
| `500` | Internal Server Error | `{ "success": false, "message": "Server error" }` |
