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
| Documentation (2) | Setup, environment, schema, and assessment demo notes in this README and `docs/`. |
| Demonstration (2) | Follow [the demo checklist](docs/assessment-demo.md); capture genuine screenshots of the running application for the submission. |

This maps the implementation to the rubric; it does not guarantee a mark. Demonstrate the running system and be prepared to explain your design and code. Follow your institution’s academic-integrity rules and cite any external code or assets you use.

## Run locally with Docker Desktop

This setup starts the React frontend, Node.js API, and a local MongoDB database together. It does not use MongoDB Atlas, so each person can run the project without adding their IP address to an Atlas allowlist.

### Requirements

- Git
- Docker Desktop with Docker Compose

### Start the project

1. Clone or download this repository.
2. Open a terminal in the project root (the folder containing `docker-compose.yml`).
3. Run:

   ```sh
   docker compose up --build
   ```

4. Open [http://localhost:5173](http://localhost:5173).

The API is available at `http://localhost:5000`. MongoDB data is stored in a Docker volume and remains available after stopping and restarting the containers.

The local Docker setup automatically adds 14 clearly labeled sample events across Music, Technology, Sports, Business, Education, Entertainment, and Other the first time it starts. Existing events are not replaced, and the samples can be searched and filtered in Discover. Set `SEED_DEMO_EVENTS=false` in `docker-compose.yml` if you do not want sample events.

Ticket and seat availability is polled from the API every five seconds on event details and refreshed when the tab regains focus. **Choose seats** opens a live seat map for Standard, VIP, and Early Bird sections. Confirmed bookings mark seats occupied, and a unique database index prevents two bookings from claiming the same seat. Ticket inventory is reserved atomically per tier, and repeated requests use an idempotency key. Availability updates are near real time via polling, not a WebSocket push channel.

Frontend and backend source folders are mounted into the containers for live reload. Most code edits should appear automatically without rebuilding. If you change a `package.json`, lockfile, or Dockerfile, stop the stack and rebuild with `docker compose up --build --renew-anon-volumes` so the containers use the updated dependencies or image.

### Stop the project

Press `Ctrl+C` in the terminal, then run:

```sh
docker compose down
```

To remove the local demo database too, run `docker compose down --volumes`. This permanently deletes the MongoDB data stored by this Compose setup.

### Notes

- This is a local demonstration setup. The included JWT secret is only for local use and must be replaced before deployment.
- Password recovery sends a one-time link by email when SMTP is configured in `backend/.env`. Copy `backend/.env.example` to `backend/.env` and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`. With the local demo fallback enabled, the app displays a reset link when SMTP is not configured. Never commit SMTP credentials, and disable `PASSWORD_RESET_DEV_LINK` for deployment.
- Each lecturer gets their own local database; their data is not shared between computers.
- If port `5173` or `5000` is already in use, stop the application using that port before starting EventHub.

## Database design

The Event entity is the main CRUD entity. Bookings reference both their customer and event. See [docs/database-erd.md](docs/database-erd.md) for the relationship diagram and field notes.

## Assessment demonstration

Use a fresh local database for a clean presentation and follow [docs/assessment-demo.md](docs/assessment-demo.md). Add your own screenshots from the running application to `docs/screenshots/`; do not submit mock screenshots in place of working features.
