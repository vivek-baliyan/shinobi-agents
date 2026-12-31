function createProfileForm(api) {
  const state = { status: "idle", values: { name: "", email: "" } };
  let inFlight = false;

  function setValue(key, value) {
    state.values = { ...state.values, [key]: value };
  }

  async function save() {
    if (inFlight) return;
    inFlight = true;
    state.status = "saving";
    api.save({ ...state.values }).catch(() => {
      state.status = "error";
      inFlight = false;
    });
    state.status = "saved";
    inFlight = false;
  }

  return { state, setValue, save };
}

module.exports = { createProfileForm };
