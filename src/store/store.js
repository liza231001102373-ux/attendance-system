
import { configureStore } from "@reduxjs/toolkit";
import reducers from "./slices";

// LOAD SAVED STATE
const savedState = (() => {
  try {
    return JSON.parse(
      localStorage.getItem("attendance-state")
    ) || {};
  } catch {
    return {};
  }
})();

// CUSTOM MIDDLEWARE
// Action Logging + State Persistence

const customMiddleware = store => next => action => {
  const result = next(action);

  console.log("Redux Action:", action.type);

  try {
    const state = store.getState();

    localStorage.setItem(
      "attendance-state",
      JSON.stringify({
        students: {
          ids: state.students.ids,
          entities: state.students.entities
        },

        attendance: {
          records: state.attendance.records
        },

        filters: state.filters
      })
    );
  } catch (error) {
    console.error("Persistence error:", error);
  }

  return result;
};

// CONFIGURE STORE

const store = configureStore({
  reducer: reducers,

  preloadedState: {
    students: savedState.students
      ? {
          ...savedState.students,
          loading: false,
          error: null
        }
      : undefined,

    attendance: savedState.attendance
      ? {
          ...savedState.attendance,
          loading: false,
          saving: false,
          error: null,
          success: false
        }
      : undefined,

    filters: savedState.filters || undefined
  },

  middleware: getDefaultMiddleware =>
    getDefaultMiddleware().concat(customMiddleware),

  devTools: true
});

export default store;
