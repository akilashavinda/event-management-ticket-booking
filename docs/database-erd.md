# EventHub database ERD

```mermaid
erDiagram
    USER ||--o{ EVENT : organizes
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives
    EVENT ||--o{ ONLINE_ATTENDANCE : tracks
    USER ||--o{ ONLINE_ATTENDANCE : attends
    EVENT ||--o{ ONLINE_MESSAGE : hosts
    USER ||--o{ ONLINE_MESSAGE : writes

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "select:false; bcrypt hash"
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
        number price "LKR; 0 means free"
        array ticketTypes "tier name, price, capacity, sold"
        string image
        number capacity
        number ticketsSold
        ObjectId organizer FK
        date createdAt
        date updatedAt
    }
    BOOKING {
        ObjectId _id PK
        ObjectId user FK
        ObjectId event FK
        number quantity
        string ticketType "Standard | VIP | Early Bird"
        array passes "unique ticketCode, seat, usedAt per ticket"
        number unitPrice "price captured at booking time"
        string idempotencyKey UK "safe request retries"
        date bookingDate
        string status "confirmed | cancelled"
        date createdAt
        date updatedAt
    }
    ONLINE_ATTENDANCE {
        ObjectId event FK
        ObjectId user FK
        ObjectId booking FK
        date firstJoinedAt
        date lastHeartbeatAt
        number totalSeconds
        string certificateCode UK
        date certificateIssuedAt
    }
    ONLINE_MESSAGE {
        ObjectId event FK
        ObjectId user FK
        string kind "chat | question"
        string text
        string answer
        date createdAt
    }
```

## Relationship and integrity notes

- One organizer can create many events. The `organizer` field references `User`; public registration cannot assign the admin role.
- One user can create multiple bookings, and each booking references one event. This keeps customer and event ownership available for authorization checks.
- Event capacity is bounded and ticket inventory is updated with bookings. A capacity edit cannot reduce capacity below tickets already sold.
- Event deletion is refused if any booking history exists, preserving the relationship and audit history. Booking cancellation changes status and restores ticket inventory rather than deleting the record.
- Unique email and query indexes are declared in the Mongoose models. Mongoose timestamps track record creation and updates.
- Each ticket pass has a unique random QR credential. Organizers can validate and atomically mark a pass as used; only an event's organizer (or an admin) can perform check-in.
- Passwords are stored as bcrypt hashes; password fields are excluded from normal query results.
