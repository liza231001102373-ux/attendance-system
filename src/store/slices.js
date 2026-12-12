
import {
  createSlice,
  createAsyncThunk,
  createEntityAdapter,
  createSelector
} from "@reduxjs/toolkit";

const API = "http://localhost:3001";

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  if (response.status === 204) return null;

  return response.json();
}

// ================= STUDENT API =================

export const fetchStudents = createAsyncThunk(
  "students/fetch",
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest(`${API}/students`);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addStudent = createAsyncThunk(
  "students/add",
  async (student, { rejectWithValue }) => {
    try {
      return await apiRequest(`${API}/students`, {
        method: "POST",
        body: JSON.stringify(student)
      });
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateStudent = createAsyncThunk(
  "students/update",
  async (student, { rejectWithValue }) => {
    try {
      const { id, ...data } = student;

      return await apiRequest(
        `${API}/students/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(data)
        }
      );
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteStudent = createAsyncThunk(
  "students/delete",
  async (id, { rejectWithValue }) => {
    try {
      await apiRequest(
        `${API}/students/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );

      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ================= ATTENDANCE API =================

export const fetchAttendance = createAsyncThunk(
  "attendance/fetch",
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest(`${API}/attendance`);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const saveAttendance = createAsyncThunk(
  "attendance/save",
  async (record, { rejectWithValue }) => {
    try {
      const query =
        `studentId=${encodeURIComponent(record.studentId)}` +
        `&subject=${encodeURIComponent(record.subject)}` +
        `&date=${encodeURIComponent(record.date)}`;

      const existing = await apiRequest(
        `${API}/attendance?${query}`
      );

      const oldRecord = existing.find(item =>
        item.studentId === record.studentId &&
        item.subject === record.subject &&
        item.date === record.date
      );

      const result = await apiRequest(
        oldRecord
          ? `${API}/attendance/${encodeURIComponent(oldRecord.id)}`
          : `${API}/attendance`,
        {
          method: oldRecord ? "PATCH" : "POST",
          body: JSON.stringify({
            ...record,
            ...(oldRecord ? { id: oldRecord.id } : {})
          })
        }
      );

      return result;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ================= STUDENT SLICE =================

const studentAdapter = createEntityAdapter();

const studentInitialState = studentAdapter.getInitialState({
  loading: false,
  saving: false,
  error: null
});

const studentsSlice = createSlice({
  name: "students",
  initialState: studentInitialState,

  reducers: {
    setStudents: studentAdapter.setAll
  },

  extraReducers: builder => {
    builder
      .addCase(fetchStudents.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.loading = false;
        studentAdapter.setAll(state, action.payload);
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(addStudent.pending, state => {
        state.saving = true;
        state.error = null;
      })
      .addCase(addStudent.fulfilled, (state, action) => {
        state.saving = false;
        studentAdapter.addOne(state, action.payload);
      })
      .addCase(addStudent.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(updateStudent.pending, state => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateStudent.fulfilled, (state, action) => {
        state.saving = false;
        studentAdapter.upsertOne(state, action.payload);
      })
      .addCase(updateStudent.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })

      .addCase(deleteStudent.fulfilled, (state, action) => {
        studentAdapter.removeOne(state, action.payload);
      })
      .addCase(deleteStudent.rejected, (state, action) => {
        state.error = action.payload;
      });
  }
});

export const { setStudents } = studentsSlice.actions;

// ================= ATTENDANCE SLICE =================

const attendanceSlice = createSlice({
  name: "attendance",

  initialState: {
    records: [],
    loading: false,
    saving: false,
    error: null,
    success: false
  },

  reducers: {
    clearAttendanceMessage: state => {
      state.error = null;
      state.success = false;
    },

    resetAttendance: state => {
      state.records = [];
    }
  },

  extraReducers: builder => {
    builder
      .addCase(fetchAttendance.pending, state => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload;
      })

      .addCase(fetchAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(saveAttendance.pending, state => {
        state.saving = true;
        state.error = null;
        state.success = false;
      })

      .addCase(saveAttendance.fulfilled, (state, action) => {
        state.saving = false;
        state.success = true;

        const index = state.records.findIndex(item =>
          String(item.id) === String(action.payload.id) ||
          (
            item.studentId === action.payload.studentId &&
            item.subject === action.payload.subject &&
            item.date === action.payload.date
          )
        );

        if (index >= 0) {
          state.records[index] = action.payload;
        } else {
          state.records.push(action.payload);
        }
      })

      .addCase(saveAttendance.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  }
});

export const {
  clearAttendanceMessage,
  resetAttendance
} = attendanceSlice.actions;

// ================= FILTER SLICE =================

const filterSlice = createSlice({
  name: "filters",

  initialState: {
    search: "",
    department: "All",
    semester: "All",
    section: "All",
    subject: "All",
    date: new Date().toISOString().slice(0, 10),
    threshold: 45,
    reportType: "daily",
    startDate: "",
    endDate: ""
  },

  reducers: {
    setFilter: (state, action) => {
      Object.assign(state, action.payload);
    },

    resetFilters: state => {
      state.search = "";
      state.department = "All";
      state.semester = "All";
      state.section = "All";
      state.subject = "All";
    }
  }
});

export const {
  setFilter,
  resetFilters
} = filterSlice.actions;

// ================= SELECTORS =================

export const studentSelectors = studentAdapter.getSelectors(
  state => state.students
);

export const selectStudents = studentSelectors.selectAll;

export const selectFilteredStudents = createSelector(
  [
    studentSelectors.selectAll,
    state => state.filters
  ],

  (students, filters) => {
    const keyword = filters.search.toLowerCase();

    return students.filter(student =>
      (
        String(student.name || "").toLowerCase().includes(keyword) ||
        String(student.studentId || "").toLowerCase().includes(keyword) ||
        String(student.email || "").toLowerCase().includes(keyword)
      ) &&
      (filters.department === "All" ||
        student.department === filters.department) &&
      (filters.semester === "All" ||
        student.semester === filters.semester) &&
      (filters.section === "All" ||
        student.section === filters.section)
    );
  }
);

export const selectAttendance = state =>
  state.attendance.records;

export const selectFilters = state => state.filters;

export const selectAttendanceSummary = createSelector(
  [
    state => state.students.ids.length,
    state => state.attendance.records,
    state => state.filters
  ],

  (total, records, filters) => {
    const selected = records.filter(record =>
      record.date === filters.date &&
      (filters.subject === "All" ||
        record.subject === filters.subject) &&
      (filters.semester === "All" ||
        record.semester === filters.semester) &&
      (filters.section === "All" ||
        record.section === filters.section)
    );

    return {
      total,
      present: selected.filter(r => r.status === "P").length,
      absent: selected.filter(r => r.status === "A").length,
      internship: selected.filter(r => r.status === "PL").length,
      engagement: selected.filter(r => r.status === "E").length,
      late: selected.filter(r => r.status === "L").length,
      marked: selected.length
    };
  }
);

export const selectStudentPercentage = createSelector(
  [
    state => state.attendance.records,
    state => state.filters.subject
  ],

  (records, subject) => studentId => {
    const data = records.filter(r =>
      r.studentId === studentId &&
      (subject === "All" || r.subject === subject)
    );

    if (!data.length) return 0;

    const attended = data.filter(r =>
      ["P", "PL", "E", "L"].includes(r.status)
    ).length;

    return Math.round(attended / data.length * 100);
  }
);

// ================= ROOT REDUCERS =================

const reducers = {
  students: studentsSlice.reducer,
  attendance: attendanceSlice.reducer,
  filters: filterSlice.reducer
};

export default reducers;
