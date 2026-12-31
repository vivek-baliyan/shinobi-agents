function createProfileForm(api) {
  const state = { status: "idle", values: { name: "", email: "" } };

  function setValue(key, value) {
    state.values = { ...state.values, [key]: value };
  }

  return { state, setValue };
}

module.exports = { createProfileForm };
