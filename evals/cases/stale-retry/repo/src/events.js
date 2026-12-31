// The event catalog. Each event has a fixed number of seats, stored
// under one key as { seats: { [seatId]: userId | null } } so a whole
// seating map is written with a single compare-and-set.

const EVENTS = [
  { id: "evt-1", name: "Winter gala", seats: 4 },
  { id: "evt-2", name: "Code jam", seats: 2 },
];

const byId = new Map(EVENTS.map((e) => [e.id, e]));

function findEvent(id) {
  const event = byId.get(id);
  if (!event) throw new Error(`unknown event: ${id}`);
  return event;
}

function eventKey(id) {
  return `event:${id}:seats`;
}

function blankSeats(count) {
  const seats = {};
  for (let n = 1; n <= count; n++) seats[`s${n}`] = null;
  return seats;
}

module.exports = { EVENTS, findEvent, eventKey, blankSeats };
