# Assessment walkthrough

## Prepare

1. Start Docker Desktop and run `docker compose up --build` from the repository root.
2. Open `http://localhost:5173` and verify the API is reachable at `http://localhost:5000`.
3. Register an organizer account and a separate attendee account for the presentation.
4. Keep the terminal visible so you can show the backend and database startup if asked.

## Event CRUD walkthrough

1. **Create:** sign in as the organizer, create an event in a future date, and show the success state.
2. **Read:** locate the event in Explore Events, open its details, and show it under the organizer dashboard. Demonstrate category browsing and search/filter controls.
3. **Update:** in Explore Events as the owner, choose **Edit**, change a detail such as title or location, save, and show the updated result.
4. **Delete:** delete an event with no bookings. Then demonstrate that an event with booking history is protected from deletion.
5. **Validation and authorization:** try an invalid event date or missing required field; explain that browser validation improves feedback while the API independently validates and enforces owner permissions.
6. **Bookings:** sign in as the attendee, book tickets, show them in My Bookings, then cancel and show the updated status/inventory.
7. **Ticket and seat availability:** open an event and choose seats; show available, selected, and occupied seats across Standard, VIP, and Early Bird sections. Confirm a booking and show those seats become occupied, then explain the database constraint that prevents duplicate seat bookings.
8. **QR ticket and check-in:** open My Bookings and display one QR per ticket; as the organizer use More → Ticket check-in, scan a code, then scan it again to show that a used ticket is rejected.

## Explain the design

- Point to `backend/models/Event.js`, `backend/routes/eventRoutes.js`, and `frontend/src/pages/Events.jsx` for the main CRUD entity.
- Explain the User–Event–Booking relationships using [the ERD](database-erd.md).
- Explain that organizers may manage only their own events and that event history is retained when bookings exist.
- Describe the React frontend, Express API, MongoDB persistence, and Docker Compose development setup.

## Capture real interface evidence

Save clear screenshots from the running app into `docs/screenshots/` (create the folder if needed): landing/events, event details, organizer dashboard, edit form, My Bookings, and one validation message. Capture your own running interface; do not use fabricated UI images. Ensure no secrets, tokens, or personal account data are visible.
