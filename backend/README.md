# EventHub API

## Run locally

1. In this directory, install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`.
3. Start the API with `npm run dev` (or `npm start`). The API listens on port 5000 by default.
4. Check `http://localhost:5000/api/health` for the MongoDB connection status.

For a local MongoDB server, `MONGO_URI=mongodb://127.0.0.1:27017/eventhub` avoids Atlas network access rules. For Atlas, use the connection string from **Connect → Drivers**, URL-encode reserved characters in the database user's password, and add the development machine's public IP to **Security → Network Access**. A `0.0.0.0/0` allow-list entry is a valid CIDR range but exposes the cluster to connection attempts from any IP; use it only for short-lived development if necessary, with a unique strong database password and least-privilege database user. Restrict the allow list for deployment.

The server defaults `MONGO_DNS_SERVERS` to `1.1.1.1` because some Windows DNS configurations refuse Node's SRV lookup for Atlas. Override it with a comma-separated DNS server list if your network requires a different resolver.

Generate a private signing secret in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste the result as `JWT_SECRET`. Never commit `.env` or publish database credentials.

## API overview

- `POST /api/users/register`, `POST /api/users/login`: create an account or start a 7-day bearer-token session. Registration supports attendee and organizer roles; admin accounts must be provisioned outside public registration.
- `GET /api/users/me`, `POST /api/users/logout`, `POST /api/users/me/become-organizer`, `PUT /api/users/me/settings`, `POST /api/users/me/change-password`, `DELETE /api/users/me`: authenticated account actions.
- `GET /api/events`, `GET /api/events/categories`, `GET /api/events/:id`: public event discovery.
- `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `GET /api/events/organizer/:organizerId`: organizer-only event management. Organizers can manage only their own events.
- `POST /api/bookings`, `GET /api/bookings/user/:userId`, `DELETE /api/bookings/:bookingId`: authenticated bookings; users can access only their own reservations.

New events default to 100 tickets unless a capacity is entered. Confirmed bookings reserve inventory; cancellations release it. Existing event inventory is initialized from current confirmed bookings at backend startup.

Docker Compose sets `SEED_FEATURED_EVENTS=true` to add editable starter listings for local browsing. Three public videos from freeCodeCamp, Stanford Online, and NPR Music appear as featured learning content and are attributed to their publishers; they are not EventHub-hosted event recordings. Event rooms and organizer recordings require a confirmed ticket. Set the variable to `false` to disable starter listings.

Protected requests use `Authorization: Bearer <token>`. Set `VITE_API_URL` in the frontend environment only when the API is not at `http://localhost:5000`.

Password reset email uses SMTP. Copy `.env.example` to `.env` and fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. Port 587 normally uses `SMTP_SECURE=false` (STARTTLS); port 465 normally uses `SMTP_SECURE=true`. Keep `.env` private. `PASSWORD_RESET_DEV_LINK=true` enables a local-only reset URL fallback if SMTP is not configured; turn it off for deployment.

Paid ticket checkout uses PayHere hosted checkout when configured. Add `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_NOTIFY_URL`, and `PAYHERE_SANDBOX=true` to `backend/.env`. The notification URL must be reachable publicly by PayHere; use an HTTPS tunnel to `localhost:5000` for local sandbox tests and set the callback to `/api/payments/payhere/notify`. The signed server notification confirms payment and creates the QR ticket; the browser return alone never confirms it. Free bookings continue to work without PayHere credentials. Other notification preferences are stored for future delivery integration.
