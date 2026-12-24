# EventHub — Event Management and Ticket Booking

EventHub is a full-stack event management and ticket booking application. The main assessed entity is **Event**, stored in MongoDB and managed through organizer-only create, read, update, and delete flows.

## Assessment rubric map

| Rubric item | EventHub evidence |
| --- | --- |
| Create (4) | Organizers create events with validated details, date, location, image, and Standard/VIP/Early Bird ticket prices and capacities. |
| Read (4) | Public event list, event details, category browsing, organizer dashboard, keyword search by name/category/location, date/price/type/category filters, popularity/newest/price sorting, and server-side pagination. |
| Update (4) | Event owners can edit event details from the Events page; the API validates changes and prevents capacity going below tickets sold. |
| Delete (4) | Event owners can delete events without booking history; events with bookings are protected from unsafe deletion. |
| Validation and error handling (2) | Client required/type constraints plus server validation, authorization, not-found, conflict, and connection error responses. |
| Database design (4) | Mongoose User, Event, and Booking models with references, ticket-tier inventory, idempotency keys, timestamps, and indexes. See [database ERD](docs/database-erd.md). |
| UI/UX and responsiveness (2) | Responsive React pages, consistent navigation, event management feedback, and mobile layouts. |
| Code quality and structure (2) | Separate frontend pages/components, API routes, models, middleware, and email service. |
| Documentation (2) | Setup, environment, schema, and assessment walkthrough notes in this README and `docs/`. |
| Demonstration (2) | Follow [the assessment walkthrough](docs/assessment-walkthrough.md); capture genuine screenshots of the running application for the submission. |

This maps the implementation to the rubric; it does not guarantee a mark. Demonstrate the running system and be prepared to explain your design and code. Follow your institution’s academic-integrity rules and cite any external code or assets you use.

## Online event participation

Organizers can create Online or Hybrid events with a meeting link, optional live-stream embed, recording URL, and certificate attendance threshold. They can add a replay later by editing the completed event. Online tickets do not require seats. Confirmed attendees can open the room from My Bookings; the API verifies their booking before revealing the meeting/stream links or allowing chat and Q&A. The organizer dashboard links to the room and participant attendance list. Past recordings appear in a separate replay library in My Bookings.

The room opens at the event start time. Attendance is recorded while the attendee keeps the room open, and organizers can review participants. A recording becomes available 12 hours after the listed start time. Eligible attendees can issue and print a participation certificate. The backend checks for online reminders every five minutes; configure SMTP in `backend/.env` and `CLIENT_URL` to send 24-hour and one-hour reminders. Meeting-provider features such as presenter screen sharing are provided by the organizer’s configured meeting platform; EventHub does not implement its own screen-sharing transport.

## Run locally with Docker Desktop

This setup starts the React frontend, Node.js API, and a local MongoDB database together. It does not use MongoDB Atlas, so each person can run the project without adding their IP address to an Atlas allowlist.

### Requirements

- Git
- Docker Desktop with Docker Compose

### Start the project

1. Clone the submission branch and enter the project directory.

   ```sh
   git clone --branch feature/event-details --single-branch https://github.com/akilashavinda/event-management-ticket-booking.git
   cd event-management-ticket-booking
   ```

2. Start Docker Desktop. The first build downloads base images from Docker Hub and packages from npm. The local Docker setup uses its own MongoDB and runs without a `backend/.env` file.
3. Run:

   ```sh
   docker compose up --build
   ```

4. Open [http://localhost:5173](http://localhost:5173).

The API is available at `http://localhost:5000`. MongoDB data is stored in a Docker volume and remains available after stopping and restarting the containers.

The local Docker setup adds editable starter listings across Music, Technology, Sports, Business, Education, Entertainment, and Other the first time it starts. These listings make search and booking flows available on a fresh install; replace them with verified organizer listings before using the site for public ticket sales. Set `SEED_FEATURED_EVENTS=false` in `docker-compose.yml` to disable starter listings.

Ticket and seat availability is polled from the API every five seconds on event details and refreshed when the tab regains focus. **Choose seats** opens a live seat map for Standard, VIP, and Early Bird sections. Confirmed bookings mark seats occupied, and a unique database index prevents two bookings from claiming the same seat. Ticket inventory is reserved atomically per tier, and repeated requests use an idempotency key. Availability updates are near real time via polling, not a WebSocket push channel.

Each confirmed booking includes a separate random QR credential for every ticket. Attendees see their digital tickets in My Bookings; organizers can open **More → Ticket check-in** to scan them with a camera or validate a code manually. Check-in is organizer-authorized and single-use. Existing bookings receive credentials the next time the backend starts.

### Paid ticket checkout

Free tickets are confirmed directly. Paid tickets are held temporarily and sent through PayHere hosted checkout; the backend confirms the booking and issues QR tickets only after validating PayHere's signed server notification. Configure `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, and `PAYHERE_NOTIFY_URL` in `backend/.env`. Start with a PayHere sandbox account and keep `PAYHERE_SANDBOX=true`; switch to `false` only for a configured live merchant. PayHere needs to reach the notification URL over the public internet, so local development requires a temporary HTTPS tunnel (for example, a tunnel to port 5000) and setting the full callback URL to `<public-url>/api/payments/payhere/notify`. Never commit merchant credentials. Without these settings, free tickets still work and paid checkout displays a configuration message.

Frontend and backend source folders are mounted into the containers for live reload. Most code edits should appear automatically without rebuilding. If you change a `package.json`, lockfile, or Dockerfile, stop the stack and rebuild with `docker compose up --build --renew-anon-volumes` so the containers use the updated dependencies or image.

### Stop the project

Press `Ctrl+C` in the terminal, then run:

```sh
docker compose down
```

To remove the local database too, run `docker compose down --volumes`. This permanently deletes the MongoDB data stored by this Compose setup.

### Notes

- This is a local development setup. The included JWT secret is only for local use and must be replaced before deployment.
- Password recovery sends a one-time link by email when SMTP is configured in `backend/.env`. Copy `backend/.env.example` to `backend/.env` and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. With the development fallback enabled, the app displays a reset link when SMTP is not configured. Never commit SMTP credentials, and disable `PASSWORD_RESET_DEV_LINK` for deployment.
- Each lecturer gets their own local database; their data is not shared between computers.
- If port `5173` or `5000` is already in use, stop the application using that port before starting EventHub.

## Database design

The Event entity is the main CRUD entity. Bookings reference both their customer and event. See [docs/database-erd.md](docs/database-erd.md) for the relationship diagram and field notes.

## Assessment walkthrough

Use a fresh local database for a clean presentation and follow [docs/assessment-walkthrough.md](docs/assessment-walkthrough.md). Add your own screenshots from the running application to `docs/screenshots/`; do not submit mock screenshots in place of working features.
