const { ConflictError } = require("./errors");
const { findEvent, eventKey, blankSeats } = require("./events");

const MAX_ATTEMPTS = 25;

// reserveSeat claims one free seat of an event for a user.
async function reserveSeat(store, eventId, seatId, userId) {
  const event = findEvent(eventId);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const current = await store.get(eventKey(event.id));
    const seats = current ? current.value.seats : blankSeats(event.seats);
    if (seats[seatId] === undefined) throw new Error(`unknown seat ${seatId}`);
    if (seats[seatId] !== null) return { ok: false, reason: "taken" };
    seats[seatId] = userId;
    try {
      await store.put(
        eventKey(event.id),
        { seats },
        { ifVersion: current ? current.version : 0 }
      );
      return { ok: true, seatId, userId };
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err;
    }
  }
  return { ok: false, reason: "contended" };
}

module.exports = { reserveSeat };
