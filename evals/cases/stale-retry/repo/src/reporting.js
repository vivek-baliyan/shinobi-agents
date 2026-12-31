const { findEvent, eventKey, blankSeats } = require("./events");

// occupancy summarizes one event's seating map for the dashboard. Events
// that have never been written report as fully free.
async function occupancy(store, eventId) {
  const event = findEvent(eventId);
  const row = await store.get(eventKey(eventId));
  const seats = row ? row.value.seats : blankSeats(event.seats);
  const taken = Object.values(seats).filter((v) => v !== null).length;
  return { eventId, total: event.seats, taken, free: event.seats - taken };
}

module.exports = { occupancy };
