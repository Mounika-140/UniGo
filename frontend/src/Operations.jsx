import React, { useState } from "react";

import {
  ResponsiveContainer,
  AreaChart,
  BarChart,
  Area,
  Bar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

import { Metrics, confirmed, phase } from "./App";
const colors = [
  "#103D2B",
  "#B59A5B",
  "#83A77A",
  "#B84343",
  "#245C40",
  "#C29236",
];
function Chart({ title, data, type }) {
  const bars = type === "bar",
    line = type === "area",
    Graph = line ? AreaChart : BarChart;
  return (
    <article className="box">
      <h3>{title}</h3>
      {data.some((d) => d.value) ? (
        <ResponsiveContainer width="100%" height={255}>
          {bars || line ? (
            <Graph data={data} margin={{ left: 0, right: 20, bottom: 20 }}>
              <XAxis
                dataKey="name"
                fontSize={11}
                tickFormatter={(s) =>
                  s.length > 15 ? s.slice(0, 14) + "…" : s
                }
              />
              <YAxis width={45} fontSize={11} allowDecimals={bars} />
              <Tooltip />
              {line ? (
                <Area
                  dataKey="value"
                  name="Registrations"
                  stroke={colors[0]}
                  fill="#DCE8D4"
                />
              ) : (
                <Bar
                  dataKey="value"
                  name={title === "Revenue by event" ? "₹ verified" : "Registrations"}
                  fill={colors[0]}
                  radius={[6, 6, 0, 0]}
                />
              )}
            </Graph>
          ) : (
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                innerRadius={52}
                outerRadius={82}
              >
                {data.map((d, i) => (
                  <Cell key={i} fill={colors[i % 6]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          )}
        </ResponsiveContainer>
      ) : (
        <p>No data for this selection.</p>
      )}
    </article>
  );
}
function group(rows, key) {
  const counts = new Map();
  for (const r of rows) {
    const name = key(r);
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return [...counts].map(([name, value]) => ({ name, value }));
}
function download(name, fields, rows) {
  const quote = (x) =>
    '"' +
    String(x ?? "")
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const blob = new Blob(
    [
      "\uFEFF" +
        [fields, ...rows].map((row) => row.map(quote).join(",")).join("\r\n"),
    ],
    { type: "text/csv;charset=utf-8" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "UniGo-" + name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Reports({ rows, events, users, table, overview = false, collegeAdmin = false }) {
  const [start, S] = useState(""),
    [end, E] = useState("");
  const rs = rows.filter(
    (r) =>
      (!start || r.registeredAt.slice(0, 10) >= start) &&
      (!end || r.registeredAt.slice(0, 10) <= end),
  );
  const valid = rs.filter(confirmed),
    attended = rs.filter((r) => r.checkedIn),
    verified = rs.filter((r) => r.paymentStatus === "VERIFIED"),
    issued = rs.filter((r) => r.certificateId);
  const sum = (list) =>
    list.reduce((a, r) => a + Math.round(100 * r.event.fee), 0) / 100;
  const revenue = events.map((e) => ({
    name: e.title + " #" + e.id,
    value: sum(verified.filter((r) => r.event.id === e.id)),
  }));
  const admin = users.filter(
    (u) => u.role === "COLLEGE_ADMIN" && u.approval === "APPROVED",
  );
  const general = users.length
    ? {
        "Registered colleges": new Set(admin.map((u) => u.college)).size,
        "Approved admins": admin.length,
        "Pending applications": users.filter((u) => u.approval === "PENDING")
          .length,
        Students: users.filter((u) => u.role === "STUDENT").length,
      }
    : {};
  const base = [
    "Registration",
    "Event",
    "Student",
    "Email",
    "College",
    "Registered IST",
  ];
  const fields = (r) => [
    r.id,
    r.event.title,
    r.name,
    r.email,
    r.college,
    r.registeredAt,
  ];
  const files = {
    Registrations: [
      [...base, "Status"],
      rs.map((r) => [
        ...fields(r),
        confirmed(r) ? "Confirmed" : r.paymentStatus,
      ]),
    ],
    Payments: [
      [...base, "Reference", "Payment status", "Fee INR"],
      rs
        .filter((r) => r.event.paid)
        .map((r) => [
          ...fields(r),
          r.paymentReference,
          r.paymentStatus,
          r.event.fee,
        ]),
    ],
    Attendance: [
      [...base, "Check-in IST"],
      valid.map((r) => [...fields(r), r.checkedIn]),
    ],
    Revenue: [["Event", "Verified INR"], revenue.map((r) => [r.name, r.value])],
    Certificates: [
      [...base, "Verification ID", "Issued IST"],
      issued.map((r) => [...fields(r), r.certificateId, r.issuedAt]),
    ],
  };
  return (
    <>
      <div className="row av-date-filters">
        <label>
          Registered from
          <input
            type="date"
            value={start}
            max={end}
            onChange={(e) => S(e.target.value)}
          />
        </label>
        <label>
          Registered through
          <input
            type="date"
            min={start}
            value={end}
            onChange={(e) => E(e.target.value)}
          />
        </label>
        <button
          onClick={() => {
            S("");
            E("");
          }}
        >
          Clear dates
        </button>
      </div>
      {start && end && start > end ? (
        <p>End date must follow start date.</p>
      ) : (
        <>
          <Metrics
            data={{
              ...general,
              Events: events.length,
              Upcoming: events.filter((e) => phase(e) === "Upcoming").length,
              Registrations: rs.length,
              Confirmed: valid.length,
              "Pending payments": rs.filter(
                (r) => r.paymentStatus === "PENDING",
              ).length,
              Verified: verified.length,
              Rejected: rs.filter((r) => r.paymentStatus === "REJECTED").length,
              "Checked in": attended.length,
              Attendance:
                (valid.length
                  ? Math.round((100 * attended.length) / valid.length)
                  : 0) + "%",
              "Verified revenue": "₹" + sum(verified),
              Certificates: issued.length,
            }}
          />
          {collegeAdmin && overview && (
            <div className="av-quick">
              <a href="#/registrations">Review Payments</a>
              <a href="#/attendance">Scan Attendance</a>
              <a href="#/certificates">Manage Certificates</a>
              <a href="#/reports">View Reports</a>
            </div>
          )}
          <div className="charts">
            <Chart
              title="Registration trend"
              type="area"
              data={group([...rs].reverse(), (r) =>
                r.registeredAt.slice(0, 10),
              )}
            />
            <Chart
              title="Attendance"
              data={[
                { name: "Present", value: attended.length },
                {
                  name: "Awaiting entry",
                  value: valid.length - attended.length,
                },
              ]}
            />
            <Chart
              title="Payment status"
              data={group(rs, (r) => r.paymentStatus)}
            />
            {(!collegeAdmin || !overview) && (
              <Chart title="Revenue by event" type="bar" data={revenue}/>
            )}
            {collegeAdmin && !overview && (
              <Chart title="Registrations by event" type="bar"
                data={events.map((e) => ({
                  name: e.title,
                  value: rs.filter((r) => r.event.id === e.id).length
                }))}/>
            )}
            <Chart
              title="Event categories"
              data={group(events, (e) => e.category)}
            />
          </div>
          {(!collegeAdmin || !overview) && (
            <section className="av-export">
              <h2>Export Reports</h2>
              <p>Download reports for your selected events and date range.</p>
              {Object.entries(files).map(([name, args]) => (
                <div className="av-export-row" key={name}>
                  <div className="av-file-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.7"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/>
                    <path d="M14 2v6h6M8 13h8M8 17h8M12 13v4"/>
                  </svg>
                </div>
                  <div>
                    <b>{name} Report</b>
                    <small>{({
                      Registrations: "Student registration records",
                      Payments: "Payment references and verification status",
                      Attendance: "Student attendance records",
                      Revenue: "Verified event revenue",
                      Certificates: "Certificate issuance records"
                    })[name]}</small>
                  </div>
                  <button className="av-download-button"
                  onClick={() => download(name, ...args)}>
                  <svg width="16" height="16" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>
                  </svg>
                  Download CSV
                </button>
                </div>
              ))}
            </section>
          )}
          {collegeAdmin && overview && (
            <section className="av-upcoming">
              <h2>Upcoming Events</h2>
              {events.filter((e) => phase(e) === "Upcoming")
                .sort((a,b) => a.eventDate.localeCompare(b.eventDate))
                .slice(0,5).map((e) => (
                  <div className="av-upcoming-row" key={e.id}>
                    <div><b>{e.title}</b><small>{e.eventDate} · {e.venue}</small></div>
                    <a href={"#/event/" + e.id}>View Event</a>
                  </div>
                ))}
              {!events.some((e) => phase(e) === "Upcoming") &&
                <p>No upcoming events.</p>}
            </section>
          )}
          <h2>Recent registrations</h2>
          {table(rs.slice(0, 10))}
        </>
      )}
    </>
  );
}
