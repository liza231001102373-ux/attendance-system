
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  Users, CalendarCheck, UserCheck, UserX,
  Search, Plus, Pencil, Trash2, Download,
  LayoutDashboard, ClipboardList, ChartNoAxesCombined,
  GraduationCap, Menu, X, RefreshCw, Save,
  AlertTriangle, BookOpen
} from "lucide-react";

import {
  fetchStudents,
  fetchAttendance,
  saveAttendance,
  setFilter,
  resetFilters,
  selectStudents,
  selectFilteredStudents,
  selectAttendance,
  selectFilters,
  selectAttendanceSummary,
  selectStudentPercentage,
  clearAttendanceMessage,
  setStudents
} from "./store/slices";

import "./App.css";

const API = "http://localhost:3001";

const subjects = [
  "Artificial Intelligence",
  "Database Management",
  "Computer Networks",
  "Web Development",
  "Mathematics"
];

const departments = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical",
  "Civil"
];

const initialForm = {
  studentId: "",
  name: "",
  department: "Computer Science",
  semester: "Semester 1",
  section: "A",
  email: ""
};

// COMPONENTS OUTSIDE APP
function FormInput({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="form-field">
      <label>{label}</label>
      <input
        type={type}
        required={label !== "Start Date (Optional)" &&
                 label !== "End Date (Optional)"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function FormSelect({ label, value, options, onChange }) {
  return (
    <div className="form-field">
      <label>{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {options.map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
    </div>
  );
}

function PageHeading({ title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={23} />
      </div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

function SidebarItem({ id, icon: Icon, label, page, setPage, closeMenu }) {
  return (
    <button
      className={`nav-item ${page === id ? "active" : ""}`}
      onClick={() => {
        setPage(id);
        closeMenu();
      }}
    >
      <Icon size={19} />
      <span>{label}</span>
    </button>
  );
}

// MAIN APP
function App() {
  const dispatch = useDispatch();

  const students = useSelector(selectStudents);
  const filteredStudents = useSelector(selectFilteredStudents);
  const attendance = useSelector(selectAttendance);
  const filters = useSelector(selectFilters);
  const summary = useSelector(selectAttendanceSummary);

  const loading = useSelector(state => state.students.loading);
  const saving = useSelector(state => state.attendance.saving);

  const error = useSelector(state =>
    state.students.error || state.attendance.error
  );

  const success = useSelector(state => state.attendance.success);

  const percentageSelector = useSelector(
    state => selectStudentPercentage(state)
  );

  const [page, setPage] = useState("dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [statuses, setStatuses] = useState({});
  const [message, setMessage] = useState("");
  const [savingStudent, setSavingStudent] = useState(false);

  // FETCH INITIAL DATA
  useEffect(() => {
    dispatch(fetchStudents());
    dispatch(fetchAttendance());
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      setMessage(error);
    } else if (success) {
      setMessage("Attendance saved successfully!");
    }
  }, [error, success]);

  function changeFilter(name, value) {
    dispatch(setFilter({ [name]: value }));
  }

  // REFRESH STUDENT DATA FROM SERVER
  async function refreshStudents() {
    await dispatch(fetchStudents()).unwrap();
  }

  // STUDENT ADD / UPDATE
  async function submitStudent(e) {
    e.preventDefault();

    if (savingStudent) return;

    const studentData = {
      studentId: form.studentId.trim(),
      name: form.name.trim(),
      department: form.department,
      semester: form.semester,
      section: form.section,
      email: form.email.trim()
    };

    if (
      !studentData.studentId ||
      !studentData.name ||
      !studentData.email
    ) {
      setMessage("Please fill all required fields.");
      return;
    }

    const duplicate = students.some(student =>
      student.studentId.toLowerCase() ===
        studentData.studentId.toLowerCase() &&
      String(student.id) !== String(editingId)
    );

    if (duplicate) {
      setMessage("This Student ID already exists!");
      return;
    }

    setSavingStudent(true);

    try {
      const isEditing = editingId !== null;

      const url = isEditing
        ? `${API}/students/${editingId}`
        : `${API}/students`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(studentData)
      });

      if (!response.ok) {
        throw new Error("Unable to save student data.");
      }

      await response.json();
      await refreshStudents();

      setForm(initialForm);
      setEditingId(null);
      setShowForm(false);

      setMessage(
        isEditing
          ? "Student updated successfully!"
          : "Student added successfully!"
      );

    } catch (err) {
      setMessage(err.message || "Something went wrong.");
    } finally {
      setSavingStudent(false);
    }
  }

  // EDIT STUDENT
  function editStudent(student) {
    setForm({
      studentId: student.studentId || "",
      name: student.name || "",
      department: student.department || "Computer Science",
      semester: student.semester || "Semester 1",
      section: student.section || "A",
      email: student.email || ""
    });

    setEditingId(student.id);
    setShowForm(true);
    setPage("students");
  }

  // DELETE STUDENT
  async function removeStudent(id) {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/students/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete student.");
      }

      await refreshStudents();
      setMessage("Student deleted successfully!");

    } catch (err) {
      setMessage(err.message);
    }
  }

  // ATTENDANCE
  function markStatus(id, status) {
    setStatuses(prev => ({
      ...prev,
      [id]: status
    }));
  }

  async function submitAttendance(student) {
    const status = statuses[student.studentId];

    if (!status) {
      setMessage("Please select an attendance status first.");
      return;
    }

    if (filters.subject === "All") {
      setMessage("Please select a subject first.");
      return;
    }

    const record = {
      studentId: student.studentId,
      studentName: student.name,
      department: student.department,
      semester: student.semester,
      section: student.section,
      subject: filters.subject,
      date: filters.date,
      status
    };

    const duplicate = attendance.find(r =>
      r.studentId === student.studentId &&
      r.subject === filters.subject &&
      r.date === filters.date
    );

    if (duplicate) {
      record.id = duplicate.id;
    }

    try {
      await dispatch(saveAttendance(record)).unwrap();

      await dispatch(fetchAttendance()).unwrap();

      setMessage(
        duplicate
          ? "Attendance updated successfully!"
          : "Attendance marked successfully!"
      );

      setStatuses(prev => {
        const next = { ...prev };
        delete next[student.studentId];
        return next;
      });

    } catch (err) {
      setMessage(err || "Unable to save attendance.");
    }
  }

  function markAll(status) {
    const next = {};

    filteredStudents.forEach(student => {
      next[student.studentId] = status;
    });

    setStatuses(next);
  }

  // REPORT RECORDS
  const reportRecords = useMemo(() => {
    return attendance.filter(record => {
      const date = record.date || "";

      const matchesDate =
        filters.reportType === "daily"
          ? date === filters.date
          : date.startsWith(filters.date.slice(0, 7));

      return (
        matchesDate &&
        (filters.subject === "All" ||
          record.subject === filters.subject) &&
        (filters.semester === "All" ||
          record.semester === filters.semester) &&
        (filters.section === "All" ||
          record.section === filters.section) &&
        (!filters.startDate ||
          date >= filters.startDate) &&
        (!filters.endDate ||
          date <= filters.endDate)
      );
    });
  }, [attendance, filters]);

  // CSV EXPORT
  function exportCSV() {
    if (!reportRecords.length) {
      setMessage(
        "No report data available. Please select a date containing attendance records."
      );
      return;
    }

    const headers = [
      "Student ID",
      "Student Name",
      "Department",
      "Semester",
      "Section",
      "Subject",
      "Date",
      "Status"
    ];

    const rows = reportRecords.map(r => [
      r.studentId,
      r.studentName || r.name || "",
      r.department,
      r.semester,
      r.section,
      r.subject,
      r.date,
      r.status
    ]);

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "attendance-report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setMessage("CSV report exported successfully!");
  }

  // REPORT COUNTS
  const reportCounts = {
    present: reportRecords.filter(r => r.status === "P").length,
    absent: reportRecords.filter(r => r.status === "A").length,
    internship: reportRecords.filter(r => r.status === "PL").length,
    engagement: reportRecords.filter(r => r.status === "E").length,
    late: reportRecords.filter(r => r.status === "L").length
  };

  const totalRecords = reportRecords.length;

  const attended =
    reportCounts.present +
    reportCounts.internship +
    reportCounts.engagement +
    reportCounts.late;

  const reportRate = totalRecords
    ? Math.round((attended / totalRecords) * 100)
    : 0;

  const presentPercentage = summary.marked
    ? Math.round(
        ((summary.present +
          summary.internship +
          summary.engagement +
          summary.late) / summary.marked) * 100
      )
    : 0;

  const lowAttendance = students.filter(student => {
    return (
      percentageSelector(student.id) < filters.threshold &&
      attendance.some(r => r.studentId === student.studentId)
    );
  });

  // FILTER BAR
  function FilterBar() {
    return (
      <div className="filter-bar">

        <div className="filter-control">
          <label>Search Student</label>
          <div className="search-field">
            <Search size={17} />
            <input
              placeholder="Name or ID..."
              value={filters.search}
              onChange={e => changeFilter("search", e.target.value)}
            />
          </div>
        </div>

        <div className="filter-control">
          <label>Department</label>
          <select
            value={filters.department}
            onChange={e => changeFilter("department", e.target.value)}
          >
            <option>All</option>
            {departments.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>

        <div className="filter-control">
          <label>Semester</label>
          <select
            value={filters.semester}
            onChange={e => changeFilter("semester", e.target.value)}
          >
            <option>All</option>
            {[1,2,3,4,5,6,7,8].map(n => (
              <option key={n}>Semester {n}</option>
            ))}
          </select>
        </div>

        <div className="filter-control">
          <label>Section</label>
          <select
            value={filters.section}
            onChange={e => changeFilter("section", e.target.value)}
          >
            <option>All</option>
            {["A","B","C","D"].map(s => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <button
          className="outline-btn"
          onClick={() => dispatch(resetFilters())}
        >
          <RefreshCw size={15} /> Reset
        </button>
      </div>
    );
  }

  // DASHBOARD
  function Dashboard() {
    return (
      <>
        <div className="welcome-banner">
          <div>
            <span className="welcome-label">
              STUDENT MANAGEMENT
            </span>
            <h1>Attendance Dashboard</h1>
            <p>
              Monitor students and track attendance effortlessly.
            </p>
          </div>

          <div className="banner-icon">
            <GraduationCap size={66} />
          </div>
        </div>

        <div className="stats-grid">
          <StatCard
            icon={Users}
            label="Total Students"
            value={summary.total}
            color="purple"
          />

          <StatCard
            icon={UserCheck}
            label="Present"
            value={summary.present}
            color="green"
          />

          <StatCard
            icon={UserX}
            label="Absent"
            value={summary.absent}
            color="red"
          />

          <StatCard
            icon={CalendarCheck}
            label="Late"
            value={summary.late}
            color="orange"
          />
        </div>

        <div className="dashboard-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Attendance Overview</h3>
                <p>Selected date and class summary</p>
              </div>
              <span className="small-badge">
                {presentPercentage}%
              </span>
            </div>

            <div className="overview-number">
              {presentPercentage}%
              <span> Attendance Rate</span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${presentPercentage}%` }}
              />
            </div>

            {[
              ["Present", summary.present],
              ["Absent", summary.absent],
              ["Internship", summary.internship],
              ["Official", summary.engagement],
              ["Late", summary.late]
            ].map(([name, value]) => (
              <div className="legend-item" key={name}>
                <span>{name}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Attendance Summary</h3>
                <p>Daily class statistics</p>
              </div>
              <ChartNoAxesCombined color="#7255db" />
            </div>

            <div
              className="summary-circle"
              style={{ "--percentage": `${presentPercentage}%` }}
            >
              <div>
                <strong>{presentPercentage}%</strong>
                <span>Present rate</span>
              </div>
            </div>

            <p className="center-text">
              {summary.marked} attendance records marked
            </p>
          </div>
        </div>

        <div className="panel warning-panel">
          <div className="panel-heading">
            <div>
              <h3>
                <AlertTriangle size={19} /> Low Attendance Alert
              </h3>
              <p>
                Students below {filters.threshold}% attendance
              </p>
            </div>

            <button
              className="text-btn"
              onClick={() => setPage("reports")}
            >
              View Reports →
            </button>
          </div>

          <div className="threshold-row">
            <label>Attendance Threshold</label>
            <strong>{filters.threshold}%</strong>
          </div>

          <input
            type="range"
            min="0"
            max="100"
            value={filters.threshold}
            onChange={e =>
              changeFilter("threshold", Number(e.target.value))
            }
            className="range-input"
          />

          {lowAttendance.length ? (
            lowAttendance.map(student => (
              <div className="alert-student" key={student.id}>
                <div className="avatar">
                  {student.name.charAt(0)}
                </div>
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.studentId}</p>
                </div>
                <span className="danger-badge">
                  {percentageSelector(student.id)}%
                </span>
              </div>
            ))
          ) : (
            <p className="empty-message">
              No students below the selected threshold.
            </p>
          )}
        </div>
      </>
    );
  }

  // STUDENTS PAGE
  function StudentsPage() {
    return (
      <>
        <PageHeading
          title="Student Management"
          subtitle="Manage all student records in one place."
          action={
            <button
              className="primary-btn"
              onClick={() => {
                setForm(initialForm);
                setEditingId(null);
                setShowForm(!showForm);
              }}
            >
              <Plus size={18} /> Add Student
            </button>
          }
        />

        {showForm && (
          <form
            className="panel student-form"
            onSubmit={submitStudent}
          >
            <h3>
              {editingId ? "Edit Student" : "Add New Student"}
            </h3>

            <div className="form-grid">
              <FormInput
                label="Student ID"
                value={form.studentId}
                onChange={v =>
                  setForm(prev => ({ ...prev, studentId: v }))
                }
                placeholder="STU001"
              />

              <FormInput
                label="Full Name"
                value={form.name}
                onChange={v =>
                  setForm(prev => ({ ...prev, name: v }))
                }
                placeholder="Enter student name"
              />

              <FormInput
                label="Email"
                value={form.email}
                onChange={v =>
                  setForm(prev => ({ ...prev, email: v }))
                }
                placeholder="student@gmail.com"
                type="email"
              />

              <FormSelect
                label="Department"
                value={form.department}
                options={departments}
                onChange={v =>
                  setForm(prev => ({ ...prev, department: v }))
                }
              />

              <FormSelect
                label="Semester"
                value={form.semester}
                options={[1,2,3,4,5,6,7,8].map(n => `Semester ${n}`)}
                onChange={v =>
                  setForm(prev => ({ ...prev, semester: v }))
                }
              />

              <FormSelect
                label="Section"
                value={form.section}
                options={["A","B","C","D"]}
                onChange={v =>
                  setForm(prev => ({ ...prev, section: v }))
                }
              />
            </div>

            <div className="form-buttons">
              <button
                className="primary-btn"
                type="submit"
                disabled={savingStudent}
              >
                <Save size={17} />
                {savingStudent
                  ? "Saving..."
                  : editingId
                    ? "Update Student"
                    : "Save Student"}
              </button>

              <button
                type="button"
                className="outline-btn"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(initialForm);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <FilterBar />

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Student Records</h3>
              <p>{filteredStudents.length} students found</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Section</th>
                  <th>Email</th>
                  <th>Attendance</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id}>
                    <td>
                      <div className="student-name">
                        <div className="avatar">
                          {student.name?.charAt(0)}
                        </div>
                        <strong>{student.name}</strong>
                      </div>
                    </td>

                    <td>{student.studentId}</td>
                    <td>{student.department}</td>
                    <td>{student.semester}</td>
                    <td>{student.section}</td>
                    <td>{student.email}</td>

                    <td>
                      <span
                        className={
                          percentageSelector(student.id) <
                          filters.threshold
                            ? "danger-badge"
                            : "success-badge"
                        }
                      >
                        {percentageSelector(student.id)}%
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="icon-btn edit-icon"
                          onClick={() => editStudent(student)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="icon-btn delete-icon"
                          onClick={() => removeStudent(student.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!filteredStudents.length && (
              <p className="empty-message">
                No students found.
              </p>
            )}
          </div>
        </div>
      </>
    );
  }

  // ATTENDANCE PAGE
  function AttendancePage() {
    const marked = attendance.filter(r =>
      r.date === filters.date &&
      r.subject === filters.subject &&
      (filters.semester === "All" ||
        r.semester === filters.semester) &&
      (filters.section === "All" ||
        r.section === filters.section)
    );

    return (
      <>
        <PageHeading
          title="Mark Attendance"
          subtitle="Select a class, subject and date to record attendance."
        />

        <div className="panel attendance-settings">
          <div className="form-grid">
            <FormInput
              label="Attendance Date"
              type="date"
              value={filters.date}
              onChange={v => changeFilter("date", v)}
            />

            <FormSelect
              label="Subject"
              value={filters.subject}
              options={["All", ...subjects]}
              onChange={v => changeFilter("subject", v)}
            />

            <FormSelect
              label="Semester"
              value={filters.semester}
              options={[
                "All",
                ...[1,2,3,4,5,6,7,8].map(n => `Semester ${n}`)
              ]}
              onChange={v => changeFilter("semester", v)}
            />

            <FormSelect
              label="Section"
              value={filters.section}
              options={["All","A","B","C","D"]}
              onChange={v => changeFilter("section", v)}
            />
          </div>
        </div>

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Attendance Register</h3>
              <p>
                {filteredStudents.length} students · {marked.length} marked
              </p>
            </div>

            <div className="quick-actions">
              <button
                className="quick-btn"
                onClick={() => markAll("P")}
              >
                All Present
              </button>

              <button
                className="quick-btn"
                onClick={() => markAll("A")}
              >
                All Absent
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Attendance Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => {
                  const old = attendance.find(r =>
                    r.studentId === student.studentId &&
                    r.subject === filters.subject &&
                    r.date === filters.date
                  );

                  const current =
                    statuses[student.studentId] ||
                    old?.status ||
                    "";

                  return (
                    <tr key={student.id}>
                      <td>{student.studentId}</td>
                      <td><strong>{student.name}</strong></td>
                      <td>{student.department}</td>

                      <td>
                        <select
                          className="status-select"
                          value={current}
                          onChange={e =>
                            markStatus(
                              student.studentId,
                              e.target.value
                            )
                          }
                        >
                          <option value="">Select status</option>
                          <option value="P">Present (P)</option>
                          <option value="A">Absent (A)</option>
                          <option value="PL">Internship Placed (PL)</option>
                          <option value="E">Official Engagement (E)</option>
                          <option value="L">Late (L)</option>
                        </select>
                      </td>

                      <td>
                        <button
                          className="primary-btn save-small"
                          disabled={
                            saving ||
                            !current ||
                            filters.subject === "All"
                          }
                          onClick={() => submitAttendance(student)}
                        >
                          <Save size={15} /> Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!filteredStudents.length && (
              <p className="empty-message">
                No students in this class.
              </p>
            )}
          </div>
        </div>
      </>
    );
  }

  // REPORTS PAGE
  function ReportsPage() {
    const dailyRows = students.map(student => {
      const records = reportRecords.filter(r =>
        r.studentId === student.studentId
      );

      const present = records.filter(r =>
        ["P","PL","E","L"].includes(r.status)
      ).length;

      return {
        ...student,
        total: records.length,
        present,
        percentage: records.length
          ? Math.round((present / records.length) * 100)
          : 0
      };
    }).filter(s => s.total > 0);

    return (
      <>
        <PageHeading
          title="Attendance Reports"
          subtitle="Generate daily and monthly reports and export data."
        />

        <div className="panel report-filters">
          <div className="form-grid">

            <FormSelect
              label="Report Type"
              value={filters.reportType}
              options={["daily","monthly"]}
              onChange={v => changeFilter("reportType", v)}
            />

            <FormInput
              label={
                filters.reportType === "daily"
                  ? "Report Date"
                  : "Select Month"
              }
              type={
                filters.reportType === "daily"
                  ? "date"
                  : "month"
              }
              value={
                filters.reportType === "daily"
                  ? filters.date
                  : filters.date.slice(0,7)
              }
              onChange={v =>
                changeFilter(
                  "date",
                  filters.reportType === "monthly"
                    ? `${v}-01`
                    : v
                )
              }
            />

            <FormSelect
              label="Subject"
              value={filters.subject}
              options={["All", ...subjects]}
              onChange={v => changeFilter("subject", v)}
            />

            <FormSelect
              label="Semester"
              value={filters.semester}
              options={[
                "All",
                ...[1,2,3,4,5,6,7,8].map(n => `Semester ${n}`)
              ]}
              onChange={v => changeFilter("semester", v)}
            />

            <FormSelect
              label="Section"
              value={filters.section}
              options={["All","A","B","C","D"]}
              onChange={v => changeFilter("section", v)}
            />

            <FormInput
              label="Start Date (Optional)"
              type="date"
              value={filters.startDate}
              onChange={v => changeFilter("startDate", v)}
            />

            <FormInput
              label="End Date (Optional)"
              type="date"
              value={filters.endDate}
              onChange={v => changeFilter("endDate", v)}
            />
          </div>

          <button
            className="primary-btn export-btn"
            onClick={exportCSV}
          >
            <Download size={17} /> Export CSV
          </button>
        </div>

        <div className="stats-grid report-stats">
          <StatCard
            icon={ClipboardList}
            label="Total Records"
            value={totalRecords}
            color="purple"
          />

          <StatCard
            icon={UserCheck}
            label="Present"
            value={reportCounts.present}
            color="green"
          />

          <StatCard
            icon={UserX}
            label="Absent"
            value={reportCounts.absent}
            color="red"
          />

          <StatCard
            icon={ChartNoAxesCombined}
            label="Attendance Rate"
            value={`${reportRate}%`}
            color="orange"
          />
        </div>

        <div className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h3>Student Attendance Report</h3>
              <p>Individual attendance percentages</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Total Classes</th>
                  <th>Attended</th>
                  <th>Percentage</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {dailyRows.map(student => (
                  <tr key={student.id}>
                    <td>{student.studentId}</td>
                    <td>{student.name}</td>
                    <td>{student.total}</td>
                    <td>{student.present}</td>

                    <td>
                      <div className="report-progress">
                        <span>{student.percentage}%</span>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${student.percentage}%`
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td>
                      {student.percentage < filters.threshold
                        ? <span className="danger-badge">Low</span>
                        : <span className="success-badge">Good</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!dailyRows.length && (
              <p className="empty-message">
                No attendance records for the selected filters.
              </p>
            )}
          </div>
        </div>

        <div className="panel">
          <h3>Attendance Distribution</h3>

          <div className="distribution">
            {Object.entries(reportCounts).map(([key, value]) => (
              <div className="distribution-item" key={key}>
                <span>{key}</span>
                <strong>{value}</strong>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${
                        totalRecords
                          ? (value / totalRecords) * 100
                          : 0
                      }%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  // NAVIGATION
  const navigation = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard
    },
    {
      id: "students",
      label: "Students",
      icon: Users
    },
    {
      id: "attendance",
      label: "Attendance",
      icon: CalendarCheck
    },
    {
      id: "reports",
      label: "Reports",
      icon: ChartNoAxesCombined
    }
  ];

  function closeMenu() {
    setMobileMenu(false);
  }

  // MAIN UI
  return (
    <div className="app-layout">

      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>

        <div className="brand">
          <div className="brand-logo">
            <GraduationCap size={25} />
          </div>

          <div>
            <h2>Attendify</h2>
            <span>STUDENT MANAGEMENT</span>
          </div>

          <button
            className="mobile-close"
            onClick={closeMenu}
          >
            <X />
          </button>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav>
          {navigation.map(item => (
            <SidebarItem
              key={item.id}
              {...item}
              page={page}
              setPage={setPage}
              closeMenu={closeMenu}
            />
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-box">
            <div className="profile-avatar">A</div>

            <div>
              <strong>Administrator</strong>
              <span>Management Panel</span>
            </div>
          </div>

          <p>© 2026 Attendify</p>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="mobile-backdrop"
          onClick={closeMenu}
        />
      )}

      <main className="main-content">

        <header className="topbar">

          <button
            className="menu-toggle"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>

          <div>
            <span className="topbar-small">
              WELCOME BACK
            </span>
            <h3>Admin Dashboard</h3>
          </div>

          <div className="topbar-date">
            <CalendarCheck size={17} />
            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric"
            })}
          </div>
        </header>

        <div className="content-area">

          {message && (
            <div className="message-box">
              <span>{message}</span>

              <button
                onClick={() => {
                  setMessage("");
                  dispatch(clearAttendanceMessage());
                }}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {loading && students.length === 0 ? (
            <div className="loading-state">
              <div className="loader" />
              <h3>Loading student records...</h3>
              <p>Please wait while data is fetched.</p>
            </div>
          ) : (
            <>
              {page === "dashboard" && <Dashboard />}
              {page === "students" && <StudentsPage />}
              {page === "attendance" && <AttendancePage />}
              {page === "reports" && <ReportsPage />}
            </>
          )}

        </div>

        <footer className="footer">
          <span>
            © 2026 Attendify. Student Attendance Management System.
          </span>

          <span>
            Powered by React & Redux Toolkit
          </span>
        </footer>

      </main>
    </div>
  );
}

export default App;
