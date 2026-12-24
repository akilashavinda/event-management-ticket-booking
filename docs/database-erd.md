# EventHub database ERD

This ERD reflects the current Mongoose models in `backend/models/`. MongoDB stores five collections: `users`, `events`, `bookings`, `onlineattendances`, and `onlinemessages`.

![EventHub entity relationship diagram](database-erd.svg)

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives
    USER o|--o{ EVENT : organizes
    EVENT ||--o{ ONLINE_ATTENDANCE : records
    USER ||--o{ ONLINE_ATTENDANCE : attends
    BOOKING ||--o{ ONLINE_ATTENDANCE : authorizes
    EVENT ||--o{ ONLINE_MESSAGE : contains
    USER ||--o{ ONLINE_MESSAGE : writes

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash; excluded by default"
        number sessionVersion "excluded by default"
        string passwordResetTokenHash "excluded by default"
        date passwordResetExpiresAt "excluded by default"
        string role "customer | organizer | admin"
        string phone
        string avatar
        object notifications
        object eventPreferences
        date createdAt
        date updatedAt
    }
    EVENT {
        ObjectId _id PK
        string title
        string description
        date date
        string location
        string category
        string eventType "In person | Online | Hybrid"
        object onlineDetails
        number price "LKR; zero is free"
        array ticketTypes "name, price, capacity, sold"
        boolean isFeatured
        string image
        number capacity
        number ticketsSold
        ObjectId organizer FK "optional reference to User"
        date createdAt
        date updatedAt
    }
    BOOKING {
        ObjectId _id PK
        ObjectId user FK
        ObjectId event FK
        number quantity "1 to 10"
        string ticketType "Standard | VIP | Early Bird"
        array seats
        array passes "ticketCode, seat, usedAt"
        number unitPrice
        string idempotencyKey UK "unique when supplied"
        date bookingDate
        string status "pending | confirmed | cancelled"
        string paymentMethod "free | payhere"
        string paymentGatewayMethod
        string paymentStatus "not_required | pending | paid | failed | expired"
        string paymentOrderId "excluded by default"
        string paymentId
        date paymentExpiresAt
        object onlineReminders
        date createdAt
        date updatedAt
    }
    ONLINE_ATTENDANCE {
        ObjectId _id PK
        ObjectId event FK
        ObjectId user FK
        ObjectId booking FK
        date firstJoinedAt
        date lastHeartbeatAt
        number totalSeconds
        string certificateCode UK "optional; unique when supplied"
        date certificateIssuedAt
        date createdAt
        date updatedAt
    }
    ONLINE_MESSAGE {
        ObjectId _id PK
        ObjectId event FK
        ObjectId user FK
        string kind "chat | question"
        string text
        string answer
        date answeredAt
        date createdAt
        date updatedAt
    }
```

## Relationship and integrity notes

- A user may organize many events. The event's `organizer` reference is optional for imported or legacy events; when present, it points to one user.
- A user may place many bookings, and each booking belongs to one user and one event. Bookings preserve the ticket type, quantity, seats, price at booking time, payment state, and per-ticket QR pass records.
- A booking can have an online attendance record. Each attendance record references its event, user, and booking. A unique index on `(event, user)` allows one attendance record per participant per event.
- Online messages belong to one event and one user. A message is either a `chat` message or a `question`; organizer answers are stored in `answer` and `answeredAt`.
- Event capacity and each ticket tier's capacity and sold count are bounded. Inventory is reserved atomically. Unique indexes protect supplied idempotency keys, QR ticket codes, and active seat reservations.
- Free bookings are confirmed without payment. Paid bookings begin as pending and become confirmed only after the PayHere server notification is verified. Pending, failed, and expired payment states are stored on the booking.
- Eligible unpaid bookings can be cancelled and release their inventory. Paid-ticket refunds are not automated; paid bookings are not cancelled through the current API.
- User email is unique. Passwords are stored as bcrypt hashes and excluded from normal query results. Mongoose timestamps add `createdAt` and `updatedAt` to all five models.
