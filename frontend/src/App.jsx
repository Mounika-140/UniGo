import "./certificate-polish.css";
import { useRef as UniGoReportsUseRef, useEffect as UniGoReportsUseEffect } from "react";
import "./super-reports.css";
import "./super-registrations.css";
import "./super-certificates.css";
import "./super-attendance.css";
import "./super-users.css";
import "./super-events.css";
import "./super-requests.css";
import "./super-colleges.css";
import "./super-admin.css";
import "./admin-v2.css";
import "./admin-dashboard.css";
import "./student-dashboard.css";
import "./common-pages.css";
import {
  Search as ExploreSearchIcon,
  Landmark as ExploreCollegeIcon,
  Layers as ExploreCategoryIcon,
  Tag as ExploreFeeIcon,
  ArrowRight as ExploreArrow,
  ChevronLeft as ExplorePrevious,
  ChevronRight as ExploreNext,
  LayoutDashboard as DashboardIcon,
  Code2 as TechnicalIcon,
  Music as CulturalIcon,
  Trophy as SportsIcon
} from "lucide-react";
import React, { useState, useEffect, createContext, useContext } from "react";
import {
  HashRouter,
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  ArrowUpRight,
  MapPin,
  CalendarDays,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserPlus,
  LogOut,
  Ticket,
  Compass,
  ScanLine,
  Award,
  ChevronRight,
} from "lucide-react";
import { api, session } from "./api";
const Reports = React.lazy(() =>
  import("./Operations").then((m) => ({ default: m.Reports })),
);
const Scanner = React.lazy(() => import("./Scanner"));
const Context = createContext(null);
const useApp = () => useContext(Context);
const cats = [
  "Technical",
  "Workshop",
  "Cultural",
  "Sports",
  "Seminar",
  "Other",
];
const roles = ["STUDENT", "COLLEGE_ADMIN", "SUPER_ADMIN"];
const routes = {
  overview: "Overview",
  events: "Events",
  registrations: "Registrations",
  attendance: "Attendance",
  certificates: "Certificates",
  reports: "Reports",
  profile: "Profile",
  requests: "Admin Requests",
  colleges: "Colleges",
  users: "Users",
  passes: "My Passes",
  explore: "Explore Events",
  new: "Create event",
  edit: "Edit event",
};
const phase = (e) =>
  e.closed ? "Completed" : e.ongoing ? "Ongoing" : "Upcoming";
const date = (s) =>
  new Date(s + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const dates = (e) =>
  date(e.eventDate) +
  (e.eventDate === e.endDate ? "" : " – " + date(e.endDate));
const photo = (e) =>
  e.cover === "uploaded"
    ? "/api/events/" + e.id + "/cover"
    : "/images/" + (e.cover || e.category) + ".jpg";
const matches = (q, ...items) =>
  items.join(" ").toLowerCase().includes(q.trim().toLowerCase());
const values = (f) => Object.fromEntries(new FormData(f));
const confirmed = (r) => ["VERIFIED", "NOT_REQUIRED"].includes(r.paymentStatus);
function Logo() {
  return (
    <Link to="/" className="logo">
      <svg
        width="35"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
      >
        <path d="M5 5V21a14 14 0 0028 0V11M15 5V20q0 6 6 6" />
        <path stroke="#B59A5B" d="M24 10L33 3" />
      </svg>
      UniGo
    </Link>
  );
}
function Select({ label, list, set, value }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">{label}</option>
      {list.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function Search({ q, set }) {
  return (
    <input
      type="search"
      placeholder="Search…"
      aria-label="Search"
      value={q}
      onChange={(e) => set(e.target.value)}
    />
  );
}
function Status({ value }) {
  return <b className={"badge " + value}>{value?.replaceAll("_", " ")}</b>;
}
function Missing() {
  return (
    <section className="box">
      <h2>Page unavailable</h2>
      <p>Check the address or sign in with an account that has access.</p>
      <Link to="/">Return home</Link>
    </section>
  );
}
function StudentOverview() {
  return (
    <div className="c2-overview">
      <StudentOverviewContent />
    </div>
  );
}

function StudentOverviewContent() {
  const { rows, u } = useApp();
  const next = rows
    .filter((r) => confirmed(r) && !r.event.closed)
    .map((r) => r.event)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  return (
    <>
      <p>
        {u.name} · {u.college}
      </p>
      <Metrics
        data={{
          Registrations: rows.length,
          "Confirmed passes": rows.filter(confirmed).length,
          "Checked in": rows.filter((r) => r.checkedIn).length,
          Certificates: rows.filter((r) => r.certificateId).length,
        }}
      />
      <div className="row">
        <Link className="btn" to="/explore">
          Explore Events
        </Link>
        <Link to="/passes">My Passes</Link>
      </div>
      <h2>Your next events</h2>
      <Cards list={next} />
    </>
  );
}
function Empty() {
  return <p className="box">No matching records yet.</p>;
}
function Metrics({ data }) {
  return (
    <div className="metrics">
      {Object.entries(data).map(([k, v]) => (
        <div key={k}>
          <strong>{v}</strong>
          {k}
        </div>
      ))}
    </div>
  );
}
export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
function Shell() {
  const nav = useNavigate(),
    loc = useLocation(),
    [, page, id] = loc.pathname.split("/");
  const [data, D] = useState(null),
    [notice, N] = useState(""),
    [busy, B] = useState(false);
  async function load() {
    const { user: u, demo } = await session(),
      student = u?.role === roles[0],
      superuser = u?.role === roles[2],
      admin = u && !student && u.approval === "APPROVED";
    const [events, stats, records, users] = await Promise.all([
      api("/events"),
      api("/stats"),
      student
        ? api("/student/registrations")
        : admin
          ? api("/admin/records")
          : [],
      superuser ? api("/review/users") : [],
    ]);
    const own = events.filter((e) => e.organizerId === u?.id);
    const rows = student
      ? records
      : records
          .map((r) => ({
            ...r.participant,
            event: events.find((e) => e.id === r.eventId),
            registeredAt: r.date,
          }))
          .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
    D({ u, demo, student, superuser, admin, events, own, stats, rows, users });
    return u;
  }
  async function run(fn, msg, to) {
    if (busy) return;
    B(true);
    N("");
    try {
      await fn();
      const u = await load();
      if (to) nav(typeof to === "function" ? to(u) : to);
      N(msg);
    } catch (e) {
      N(e.message);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    load().catch((e) => N(e.message));
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => N(""), 6500);
      return () => clearTimeout(t);
    }
  }, [notice]);
  if (!data)
    return (
      <main>
        {notice || "Loading UniGo…"}{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    );
  const { u, student, admin, superuser, events } = data;
  const links = student
    ? [
        "overview",
        "explore",
        "registrations",
        "passes",
        "certificates",
        "profile",
      ]
    : superuser
      ? [
          "overview",
          "colleges",
          "requests",
          "events",
          "users",
          "attendance",
          "certificates",
          "registrations",
          "reports",
        ]
      : [
          "overview",
          "events",
          "registrations",
          "attendance",
          "certificates",
          "reports",
          "profile",
        ];
  const signout = (
    <button
      onClick={() => run(() => api("/logout", "POST"), "Signed out", "/")}
    >
      <LogOut size={16} /> Sign Out
    </button>
  );
  const account = "/overview";
  const auth = ["signin", "signup", "super"].includes(page);
  const external =
    ["", "about", "verify", "event", "explore"].includes(page) || auth;
  const dashboard = !external && u;

  const selected = events.find((e) => e.id == id);
  const content =
    page === "" ? (
      <Home />
    ) : page === "about" ? (
      <About />
    ) : page === "verify" ? (
      <Verify />
    ) : page === "event" ? (
      selected ? (
        <Detail e={selected} />
      ) : (
        <Missing />
      )
    ) : page === "explore" ? (
      <Explore />
    ) : !auth && !Object.hasOwn(routes, page) ? (
      <Missing />
    ) : auth || !u ? (
      <div className="auth">
        <div className="auth-visual">
  <img src="/images/campus.jpg" alt="University campus" />
  <div className="auth-overlay">
    <h2>Welcome to <span>UniGo</span></h2>
    <p>Your inter-collegiate platform to discover, register and participate in events.</p>
  </div>
</div>
        <Auth />
      </div>
    ) : !student && !admin ? (
      <section className="box">
        <h2>{u.college}</h2>Application <Status value={u.approval} />
        <p>Only approved organizers can manage events.</p>
        <button onClick={() => run(async () => {}, "Status refreshed")}>
          Refresh status
        </button>
      </section>
    ) : !links.includes(page) && !(admin && ["new", "edit"].includes(page)) ? (
      <Missing />
    ) : page === "profile" ? (
      <Profile />
    ) : page === "events" ? (
      <Explore manage />
    ) : page === "new" || page === "edit" ? (
      <Editor e={page === "edit" ? data.own.find((e) => e.id == id) : null} />
    ) : ["requests", "users", "colleges"].includes(page) ? (
      <Directory />
    ) : student && page === "overview" ? (
      <StudentOverview />
    ) : student ? (
      <Student />
    ) : (
      <React.Suspense fallback={<p>Loading records…</p>}>
        <Records />
      </React.Suspense>
    );
  return (
    <Context.Provider
      value={{ ...data, page, id, nav, run, load, N, busy, selected }}
    >
      <header>
        <Logo />
        <nav>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/explore">Explore Events</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/verify">Verify Certificate</NavLink>
          {student && (
            <>
              <NavLink to="/passes">My Passes</NavLink>
              <NavLink to="/certificates">Certificates</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </>
          )}
        </nav>
        <div className="row">
          {u ? (
            <>
              <Link className="btn" to={account}><DashboardIcon size={17} />
                Dashboard
              </Link>
              {!dashboard && signout}
            </>
          ) : (
            <>
              <Link to="/signin">Sign In</Link>
              <Link className="btn" to="/signup">
                Get Started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </header>
      {(notice || busy) && (
        <button className="toast" role="status" onClick={() => N("")}>
          {busy ? "Saving…" : notice}
        </button>
      )}
      <div data-super-admin={dashboard && superuser ? "true" : undefined} className={dashboard ? "layout" + (u?.role === "COLLEGE_ADMIN" ? " unigo-admin admin-" + page : "") : ""}>
        {dashboard && (
          <aside>
            <b>{u.name}</b>
            <small>{u.role.replaceAll("_", " ")}</small>
            {(student || admin) &&
              links.map((l) => (
                <NavLink key={l} to={"/" + l}>
                  {superuser && (
                    <span className="sa-nav-icon">
                      <SuperAdminIcon name={{
                        overview:"dashboard",
                        colleges:"school",
                        requests:"clipboard",
                        events:"calendar",
                        users:"users",
                        attendance:"scan",
                        certificates:"award",
                        registrations:"records",
                        reports:"chart"
                      }[l]}/>
                    </span>
                  )}
                  {student && ["registrations", "certificates"].includes(l)
                    ? "My "
                    : ""}
                  {routes[l]}
                </NavLink>
              ))}
            {signout}
          </aside>
        )}
        <main key={loc.pathname} data-page={page || "home"}>
          {dashboard && (student || admin) && (
            <h1>
              {student && ["registrations", "certificates"].includes(page)
                ? "My "
                : ""}
              {routes[page]}
            </h1>
          )}
          {dashboard && admin && u.role === "COLLEGE_ADMIN" && page === "overview" && (
            <section className="ua-welcome">
              <div>
                <span>COLLEGE ADMINISTRATION</span>
                <h2>Welcome back, {u.name.split(" ")[0]}!</h2>
                <p>Manage your college events, track participation and monitor performance.</p>
                <small>{u.college}</small>
              </div>
              <Link className="ua-create" to="/new">
                <CalendarDays size={19}/> Create Event
              </Link>
            </section>
          )}
          {dashboard && superuser && page === "overview" && <SuperAdminWelcome />}
          {content}
        </main>
      </div>
      <footer className="unigo-footer">
        <div className="footer-inner">

          <div className="footer-grid">

            <div className="footer-brand">
              <Logo />
              <p>
                Your inter-collegiate platform to discover,
                register and participate in events.
              </p>
            </div>

            <div className="footer-column">
              <h4>Quick Links</h4>
              <Link to="/">Home</Link>
              <Link to="/explore">Explore Events</Link>
              <Link to="/about">About</Link>
            </div>

            <div className="footer-column">
              <h4>Support</h4>
              <Link to="/verify">Verify Certificate</Link>
              <Link to="/about#support">Help &amp; Support</Link>
            </div>

            <div className="footer-column">
              <h4>Your Account</h4>
              {u ? (
                <Link to="/overview">Dashboard</Link>
              ) : (
                <>
                  <Link to="/signin">Sign In</Link>
                  <Link to="/signup">Create an Account</Link>
                </>
              )}
            </div>

          </div>

          <div className="footer-bottom">
            <span>
              &copy; {new Date().getFullYear()} UniGo. All rights reserved.
            </span>
            <span>Inter-Collegiate Events Platform</span>
          </div>

        </div>
      </footer>
    </Context.Provider>
  );
}
function Cards({ list }) {
  return list.length ? (
    <div className="grid">
      {list.map((e) => (
        <Link className="card" key={e.id} to={"/event/" + e.id}>
          <img src={photo(e)} alt="" />
          <article>
            <div className="spread">
              <small>{e.category}</small>
              <b>{e.paid ? "₹" + e.fee : "Free"}</b>
            </div>
            <h3>{e.title}</h3>
            {e.college}
            <p>
              <CalendarDays />
              {dates(e)}
            </p>
            <p>
              <MapPin />
              {e.venue}
            </p>
            <span>
              {phase(e)} {e.registrationClosed ? "· Registration closed" : ""}
            </span>
            <p>
              <b>
                View Event <ArrowUpRight />
              </b>
            </p>
          </article>
        </Link>
      ))}
    </div>
  ) : (
    <Empty />
  );
}
function Home() {
  const { events, stats, u } = useApp();
  return (
    <section className="c1-home">
      <section className="c1-hero">
        <div className="c1-hero-copy">
          <small className="c1-eyebrow">
            INTER-COLLEGIATE EVENTS PLATFORM
          </small>
          <h1>Your campus.<br />
            <em>Beyond boundaries.</em>
          </h1>
          <p>Discover exciting events, connect with students
            and create experiences beyond your campus.</p>
          <div className="c1-actions">
            <Link className="btn" to="/explore">
              Explore Events <ArrowUpRight />
            </Link>
            <Link className="c1-outline"
              to={u ? "/overview" : "/signup"}>
              {u ? "Dashboard" : "Get Started"}
            </Link>
          </div>
        </div>
        <img src="/images/campus.jpg"
          alt="University campus" />
      </section>

      <div className="c1-benefits">
        {[
          [Compass, "Discover Events", "Explore across colleges"],
          [CalendarDays, "Easy Registration", "Find your next experience"],
          [Ticket, "Digital Passes", "Convenient QR entry"],
          [Award, "Certificates", "Verified achievements"]
        ].map(([Icon, title, desc]) => (
          <article key={title}>
            <Icon />
            <div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="c1-heading">
        <div>
          <small className="c1-eyebrow">DISCOVER</small>
          <h2>Featured Events</h2>
          <p>Find your next campus experience.</p>
        </div>
        <Link to="/explore">
          View all events <ArrowUpRight />
        </Link>
      </div>

      <Cards list={events
        .filter(e => phase(e) === "Upcoming")
        .slice(0, 3)} />

      <div className="c1-heading">
        <div>
          <small className="c1-eyebrow">YOUR INTERESTS</small>
          <h2>Explore by Category</h2>
        </div>
      </div>

      <div className="c1-categories">
        {cats.map(c => (
          <Link key={c} to={"/explore/" + c}>
            <Compass />
            <b>{c}</b>
            <ChevronRight />
          </Link>
        ))}
      </div>

      <div className="c1-heading">
        <div>
          <small className="c1-eyebrow">GET INVOLVED</small>
          <h2>How UniGo Works</h2>
        </div>
      </div>

      <div className="c1-steps">
        {[
          [Compass, "Discover", "Find events across participating colleges."],
          [Ticket, "Register", "Register and receive your digital pass."],
          [ScanLine, "Participate", "Attend events and earn certificates."]
        ].map(([Icon, title, desc], i) => (
          <article key={title}>
            <span className="c1-number">0{i + 1}</span>
            <Icon />
            <h3>{title}</h3>
            <p>{desc}</p>
          </article>
        ))}
      </div>

      <Metrics data={stats} />

      <section className="c1-cta">
        <div>
          <small>FOR COLLEGES</small>
          <h2>Bring your campus together.</h2>
          <p>Organize events and manage participation.</p>
        </div>
        <Link className="c1-outline"
          to={u ? "/about" : "/signup/college"}>
          Become an Organizer <ArrowUpRight />
        </Link>
      </section>
    </section>
  );
}

function About() {
  return (
    <section className="c1-about">
      <section className="c1-hero">
        <div className="c1-hero-copy">
          <small className="c1-eyebrow">ABOUT UNIGO</small>
          <h1>Connecting campuses.<br />
            <em>Creating experiences.</em>
          </h1>
          <p>UniGo connects students and colleges through
            meaningful events, digital registration and
            verified participation certificates.</p>
          <Link className="btn" to="/explore">
            Explore Events <ArrowUpRight />
          </Link>
        </div>
        <img src="/images/students.jpg"
          alt="Students collaborating" />
      </section>

      <div className="c1-heading">
        <h2>What makes UniGo different?</h2>
      </div>

      <div className="c1-steps">
        {[
          [Compass, "Discover", "Explore opportunities beyond your college."],
          [Ticket, "Participate", "Register and access digital QR passes."],
          [Award, "Achieve", "Receive verifiable participation certificates."]
        ].map(([Icon,title,desc]) => (
          <article key={title}>
            <Icon />
            <h3>{title}</h3>
            <p>{desc}</p>
          </article>
        ))}
      </div>

      <section id="support" className="c1-support">
        <div className="c1-heading">
          <div>
            <small className="c1-eyebrow">SUPPORT</small>
            <h2>How can we help?</h2>
            <p>Frequently asked questions about UniGo.</p>
          </div>
        </div>

        <div className="c1-support-grid">
          <div className="c1-faq">
            {[
              ["How do I register for an event?",
               "Sign in as a student, explore events and select Register."],
              ["How do paid events work?",
               "Follow the organizer payment instructions and submit your transaction reference."],
              ["Where is my event pass?",
               "Confirmed registrations appear under My Passes."],
              ["How do I receive my certificate?",
               "Attend the event and download your certificate after the organizer issues it."],
              ["How do I become a College Admin?",
               "Create a College Admin account and wait for approval."]
            ].map(([q,a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>

          <article className="c1-help">
            <Award />
            <h3>Need more help?</h3>
            <p>Contact your organizing college for
              registration, payment or attendance questions.</p>
            <Link className="btn" to="/explore">
              Find Your Event
            </Link>
            <Link className="c1-outline" to="/verify">
              Verify Certificate
            </Link>
          </article>
        </div>
      </section>
    </section>
  );
}

function Auth() {
  const { page, id, run, u, demo } = useApp(),
    signup = page === "signup",
    root = page === "super",
    [visible, V] = useState(false);
  const suffix = id ? "/" + id : "";
  if (u)
    return (
      <Link to={u.role === "STUDENT" ? "/registrations" : "/overview"}>
        Continue as {u.name}
      </Link>
    );
  function submit(ev) {
    ev.preventDefault();
    const v = values(ev.target);
    run(
      () =>
        signup
          ? api("/register", "POST", v)
          : api("/login", "POST", new URLSearchParams(v)),
      signup ? "Account created. Sign in to continue." : "Welcome back",
      signup
        ? "/signin" + suffix
        : (a) =>
            a.role === "STUDENT"
              ? Number(id)
                ? "/event/" + id
                : "/explore"
              : "/overview",
    );
  }
  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="auth-heading">
        <h1>{signup ? "Create an Account" : root ? "Super Admin" : "Sign In"}</h1>
        <p>{signup ? "Join the UniGo community" : "Access your UniGo account"}</p>
      </div>
      <label>
        Role
        <select
          name="role"
          defaultValue={id === "college" ? roles[1] : undefined}
        >
          {(root ? [roles[2]] : signup ? roles.slice(0, 2) : roles).map((r) => (
            <option key={r} value={r}>
              {r.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </label>
      {signup && (
        <>
          <label>
            Full name
            <input required name="name" maxLength="100" />
          </label>
          <label>
            College
            <input required name="college" maxLength="150" />
          </label>
        </>
      )}
      <label>
        Email
        <div className="auth-input">
  <Mail size={19} />
  <input required type="email" name="email" autoComplete="email" placeholder="Enter your email" />
</div>
      </label>
      <label>
        Password
        <div className="auth-input">
          <LockKeyhole size={19} />
          <input
            required
            name="password"
            autoComplete={signup ? "new-password" : "current-password"}
            type={visible ? "text" : "password"}
            minLength="8"
            maxLength="72"
            placeholder="Enter your password"
          />
          <button
            className="password-toggle"
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => V(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </label>
      <button>{signup ? "Create account" : "Sign In"}</button>
      {!root && (
  <>
    <div className="auth-divider">
      <span>{signup ? "Already registered?" : "New to UniGo?"}</span>
    </div>
    <Link className="auth-create" to={(signup ? "/signin" : "/signup") + suffix}>
      {signup ? "Sign In" : "Create an Account"}
    </Link>
  </>
)}
      
      {demo && signup && <small>Demo only - Never send real money</small>}
    </form>
  );
}
function ExplorePublic({
  list, all, next, q, Q, cat, C,
  college, K, when, W, fee, F
}) {
  const [current, setCurrent] = useState(1);
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const activePage = Math.min(current, totalPages);

  useEffect(() => {
    setCurrent(1);
  }, [q, cat, college, when, fee]);

  const visibleEvents = list.slice(
    (activePage - 1) * perPage,
    activePage * perPage
  );

  function changePage(number) {
    setCurrent(Math.max(1, Math.min(totalPages, number)));
    document.querySelector(".explore-grid")?.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }

  function CategoryIcon({ category }) {
    if (category === "Technical") return <TechnicalIcon />;
    if (category === "Cultural") return <CulturalIcon />;
    if (category === "Sports") return <SportsIcon />;
    return <ExploreCategoryIcon />;
  }

  return (
    <section className="explore-page">
      <div className="explore-intro">
        <div className="explore-campus" aria-hidden="true" />

        <div className="explore-intro-content">
          <div className="explore-eyebrow">
            EXPLORE <i />
          </div>

          <h1>Explore Events</h1>

          <p className="explore-description">
            Discover and register for inter-collegiate events across different colleges.
          </p>

          {next && (
            <Link
              className="explore-upcoming"
              to={"/event/" + next.id}
            >
              <CalendarDays />
              <span>
                Next up: <b>{next.title} &middot; {date(next.eventDate)}</b>
              </span>
            </Link>
          )}
        </div>
      </div>

      <div className="explore-filters">

        <div className="explore-field explore-search">
          <ExploreSearchIcon />
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search events..."
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </div>

        <div className="explore-field">
          <ExploreCollegeIcon />
          <Select
            label="All colleges"
            list={[...new Set(all.map(e => e.college))]}
            value={college}
            set={K}
          />
        </div>

        <div className="explore-field">
          <ExploreCategoryIcon />
          <Select
            label="All categories"
            list={cats}
            value={cat}
            set={C}
          />
        </div>

        <div className="explore-field">
          <CalendarDays />
          <Select
            label="All dates"
            list={["Upcoming", "Ongoing", "Completed"]}
            value={when}
            set={W}
          />
        </div>

        <div className="explore-field">
          <ExploreFeeIcon />
          <Select
            label="All fees"
            list={["Free", "Paid"]}
            value={fee}
            set={F}
          />
        </div>

      </div>

      {visibleEvents.length ? (
        <div className="explore-grid">
          {visibleEvents.map(e => (
            <article className="explore-card" key={e.id}>

              <Link
                className="explore-cover"
                to={"/event/" + e.id}
                aria-label={"View " + e.title}
              >
                <img src={photo(e)} alt={e.title} loading="lazy" />

                <span className="explore-category">
                  <CategoryIcon category={e.category} />
                  {e.category}
                </span>

                <span className="explore-price">
                  {e.paid ? "\u20B9" + e.fee : "Free"}
                </span>
              </Link>

              <div className="explore-card-body">

                <h3>
                  <Link to={"/event/" + e.id}>
                    {e.title}
                  </Link>
                </h3>

                <div className="explore-meta">
                  <p>
                    <ExploreCollegeIcon />
                    <span>{e.college}</span>
                  </p>

                  <p>
                    <CalendarDays />
                    <span>{dates(e)}</span>
                  </p>

                  <p>
                    <MapPin />
                    <span>{e.venue}</span>
                  </p>
                </div>

                <div className="explore-actions">
                  <Link
                    className="explore-outline"
                    to={"/event/" + e.id}
                  >
                    View Details
                  </Link>

                  {e.registrationClosed ? (
                    <span className="explore-closed">
                      Registration Closed
                    </span>
                  ) : (
                    <Link
                      className="explore-primary"
                      to={"/event/" + e.id}
                    >
                      Register Now <ExploreArrow />
                    </Link>
                  )}
                </div>

              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="explore-empty">
          <ExploreSearchIcon />
          <h3>No matching events</h3>
          <p>Try changing your search or filters.</p>
          <button onClick={() => {
            Q(""); C(""); K(""); W(""); F("");
          }}>
            Clear filters
          </button>
        </div>
      )}

      {list.length > 0 && (
        <nav className="explore-pagination" aria-label="Event pages">

          <button
            aria-label="Previous page"
            disabled={activePage === 1}
            onClick={() => changePage(activePage - 1)}
          >
            <ExplorePrevious />
          </button>

          {Array.from({length: totalPages}, (_, i) => i + 1)
            .filter(n =>
              n === 1 ||
              n === totalPages ||
              Math.abs(n - activePage) <= 1
            )
            .map(n => (
              <button
                key={n}
                className={n === activePage ? "selected" : ""}
                aria-current={n === activePage ? "page" : undefined}
                onClick={() => changePage(n)}
              >
                {n}
              </button>
            ))}

          <button
            aria-label="Next page"
            disabled={activePage === totalPages}
            onClick={() => changePage(activePage + 1)}
          >
            <ExploreNext />
          </button>

        </nav>
      )}
    </section>
  );
}

function Explore(props) {
  const { superuser, page } = useApp();

  return superuser && page === "events"
    ? <SuperEventsWorkspace {...props}/>
    : <ExistingExplore {...props}/>;
}

function ExistingExplore({ manage }) {
  const { events, own, superuser, id, u, run, rows } = useApp(),
    [q, Q] = useState(""),
    [cat, C] = useState(cats.includes(id) ? id : ""),
    [college, K] = useState(""),
    [when, W] = useState(manage ? "" : "Upcoming"),
    [fee, F] = useState("");
  const all = manage && !superuser ? own : events;
  const list = all.filter(
    (e) =>
      matches(q, e.title, e.college, e.venue) &&
      (!cat || cat === e.category) &&
      (!college || college === e.college) &&
      (!when || phase(e) === when) &&
      (!fee || fee === (e.paid ? "Paid" : "Free")),
  );
  const next = [...all]
    .filter(e => phase(e) === "Upcoming")
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0];

  if (!manage) {
    return (
      <ExplorePublic
        list={list}
        all={all}
        next={next}
        q={q} Q={Q}
        cat={cat} C={C}
        college={college} K={K}
        when={when} W={W}
        fee={fee} F={F}
      />
    );
  }
  if (u?.role === "COLLEGE_ADMIN") {
    return (
      <div className="av-events">
        <div className="av-heading">
          <div>
            <h2>Manage Events</h2>
            <p>Create, organize and monitor your college events.</p>
          </div>
          <Link className="av-primary" to="/new">+ Create Event</Link>
        </div>

        <div className="av-tabs">
          {["", "Upcoming", "Ongoing", "Completed"].map((status) => (
            <button type="button" key={status}
              className={when === status ? "selected" : ""}
              onClick={() => W(status)}>
              {status || "All events"}
              <span>{all.filter((e) => !status || phase(e) === status).length}</span>
            </button>
          ))}
        </div>

        <div className="av-toolbar">
          <Search q={q} set={Q}/>
          <Select label="All categories" list={cats} value={cat} set={C}/>
          <Select label="All fees" list={["Free", "Paid"]} value={fee} set={F}/>
        </div>

        <div className="av-event-grid">
          {list.map((e) => (
            <article className="av-event-card" key={e.id}>
              <div className="av-event-photo">
                <img src={photo(e)} alt={e.title}/>
                <span className={"av-status " + phase(e).toLowerCase()}>
                  {phase(e)}
                </span>
              </div>
              <div className="av-event-body">
                <div className="av-event-meta">
                  <span>{e.category}</span>
                  <b>{e.paid ? "₹" + e.fee : "Free"}</b>
                </div>
                <h3>{e.title}</h3>
                <p className="av-event-date">{dates(e)}</p>
                <p className="av-event-venue">{e.venue}</p>
                <div className="av-event-count">
                  {rows.filter((r) => r.event.id === e.id).length} registrations
                </div>
                <div className="av-actions">
                  <Link to={"/event/" + e.id}>View Event</Link>
                  <Link to={"/reports/" + e.id}>Statistics</Link>
                  {e.organizerId === u.id && !e.closed && (
                    <>
                      <Link to={"/edit/" + e.id}>Edit</Link>
                      <button className="av-danger"
                        onClick={() => confirm("Delete " + e.title + "?") &&
                          run(() => api("/admin/events/" + e.id, "DELETE"), "Event deleted")}>
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        {!list.length && <Empty/>}
      </div>
    );
  }
  return (
    <>
      {manage ? (
        <Link className="btn" to="/new">
          Create event
        </Link>
      ) : (
        <h1>Explore Events</h1>
      )}
      {next && (
        <p>
          Next up ·{" "}
          <Link to={"/event/" + next.id}>
            {next.title} · {date(next.eventDate)}
          </Link>
        </p>
      )}
      <div className="filters">
        <Search q={q} set={Q} />
        <Select
          label="All colleges"
          list={[...new Set(all.map((e) => e.college))]}
          value={college}
          set={K}
        />
        <Select label="All categories" list={cats} value={cat} set={C} />
        <Select
          label="All dates"
          list={["Upcoming", "Ongoing", "Completed"]}
          value={when}
          set={W}
        />
        <Select label="All fees" list={["Free", "Paid"]} value={fee} set={F} />
      </div>
      {!manage ? (
        <Cards list={list} />
      ) : list.length ? (
        list.map((e) => (
          <article className="box spread" key={e.id}>
            <div>
              <Link to={"/event/" + e.id}>{e.title}</Link>
              <p>
                {e.college} · {dates(e)} · {phase(e)}
              </p>
            </div>
            <div className="row">
              <Link to={"/reports/" + e.id}>Statistics</Link>
              {e.organizerId === u.id && !e.closed && (
                <>
                  <Link to={"/edit/" + e.id}>Edit</Link>
                  <button
                    onClick={() =>
                      confirm("Delete " + e.title + "?") &&
                      run(
                        () => api("/admin/events/" + e.id, "DELETE"),
                        "Event deleted",
                      )
                    }
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </article>
        ))
      ) : (
        <Empty />
      )}
    </>
  );
}
function Detail({ e }) {
  const { u, student, run, demo } = useApp();
  return (
    <section className="c1-detail">
      <article className="c1-detail-content">
        <small>
          {e.category} · {phase(e)}
        </small>
        <h1>{e.title}</h1>
        <b>{e.college}</b>
        <p>{e.description}</p>
        <p>
          <MapPin />
          {e.venue}
        </p>
        <p>
          <CalendarDays />
          {dates(e)}
        </p>
        <b>{e.paid ? "₹" + e.fee : "Free entry"}</b>
        {e.paid && (
          <p>
            Pay the organizer directly. UniGo does not process payments.{" "}
            {demo ? "Demo only. Do not pay." : ""}
          </p>
        )}
        {e.joined && (
          <p>
            {e.registrationStatus} ·{" "}
            <Link to="/registrations">My Registrations</Link>
          </p>
        )}
        {e.registrationClosed ? (
          <p>Registration closed</p>
        ) : !u ? (
          <p>
            <Link className="btn" to={"/signin/" + e.id}>
              Register
            </Link>
          </p>
        ) : (
          student &&
          (!e.joined || e.registrationStatus === "REJECTED") && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                run(
                  () =>
                    api(
                      "/student/events/" + e.id + "/register",
                      "POST",
                      values(ev.target),
                    ),
                  "Registration submitted",
                  "/registrations",
                );
              }}
            >
              {e.paid && (
                <label>
                  Organizer PhonePe · {e.paymentPhone}
                  <input
                    name="paymentReference"
                    required
                    placeholder="Transaction reference"
                    minLength="6"
                    maxLength="40"
                  />
                </label>
              )}
              <button>{e.joined ? "Resubmit payment" : "Register"}</button>
            </form>
          )
        )}
      </article>
      <div className="c1-detail-photo"><img src={photo(e)} alt={e.category} /></div>
    </section>
  );
}
function Editor({ e }) {
  const { u, run, N, page } = useApp(),
    [paid, P] = useState(e?.paid),
    [cover, C] = useState(e?.cover || ""),
    [cat, K] = useState(e?.category || cats[0]);
  const [preview, setPreview] = useState("");
  if (!e && page === "edit") return <Empty />;
  function submit(ev) {
    ev.preventDefault();
    const v = values(ev.target),
      file = v.file;
    delete v.file;
    run(
      async () => {
        v.cover = cover;
        if (file.size) {
          if (
            file.size > 2097152 ||
            !["image/png", "image/jpeg"].includes(file.type)
          )
            throw Error("Choose a JPEG or PNG up to 2 MiB.");
          v.cover = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(Error("Cannot open photo"));
            r.readAsDataURL(file);
          });
        }
        await api(
          "/admin/events" + (e ? "/" + e.id : ""),
          e ? "PUT" : "POST",
          v,
        );
      },
      "Event saved",
      "/events",
    );
  }
  return (
    <form className="av-editor" onSubmit={submit}>
      <div className="av-editor-title">
        <span>EVENT INFORMATION</span>
        <h2>{e ? "Edit your event" : "Create a new event"}</h2>
        <p>{u.college}</p>
      </div>
      <h3 className="av-section-title">Basic information & schedule</h3>
      {[
        ["title", "Event name"],
        ["venue", "Venue"],
        ["eventDate", "Start date"],
        ["endDate", "End date"],
      ].map(([k, l]) => (
        <label key={k}>
          {l}
          <input
            type={k.endsWith("Date") ? "date" : "text"}
            required
            name={k}
            defaultValue={e?.[k]}
          />
        </label>
      ))}
      <label>
        Category
        <select
          name="category"
          value={cat}
          onChange={(ev) => K(ev.target.value)}
        >
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Description
        <textarea
          name="description"
          required
          maxLength="2000"
          defaultValue={e?.description}
        />
      </label>
      <h3 className="av-section-title">Pricing & payment</h3>
      <label>
        Entry
        <select
          name="entryType"
          defaultValue={paid ? "PAID" : "FREE"}
          onChange={(ev) => P(ev.target.value === "PAID")}
        >
          <option>FREE</option>
          <option>PAID</option>
        </select>
      </label>
      {paid && (
        <>
          <label>
            Fee (₹)
            <input
              type="number"
              step=".01"
              min=".01"
              name="fee"
              required
              defaultValue={e?.fee}
            />
          </label>
          <label>
            PhonePe number
            <input
              name="paymentPhone"
              required
              pattern="[6-9][0-9]{9}"
              defaultValue={e?.paymentPhone}
            />
          </label>
        </>
      )}
      <h3 className="av-section-title">Event cover</h3>
      <label>
        Cover
        <select value={cover} onChange={(ev) => C(ev.target.value)}>
          <option value="">Use category photo</option>
          {[
            ...cats,
            "code",
            "music",
            ...(e?.cover === "uploaded" ? ["uploaded"] : []),
          ].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <img
        className="preview"
        src={preview || photo({ ...e, category: cat, cover })}
        alt="Selected cover"
      />
      <label>
        Replace with JPEG or PNG · 2 MiB maximum
        <input type="file" accept="image/jpeg,image/png" name="file"
          onChange={(ev) => {
            const file = ev.target.files?.[0];
            setPreview("");
            if (!file || file.size > 2097152 ||
                !["image/jpeg","image/png"].includes(file.type)) return;
            const reader = new FileReader();
            reader.onload = () => setPreview(String(reader.result));
            reader.readAsDataURL(file);
          }}/>
      </label>
      <div className="av-editor-actions">
        <Link to="/events">Cancel</Link>
        <button>{e ? "Save Changes" : "Publish Event"}</button>
      </div>
    </form>
  );
}
function Verify() {
  const { id, nav } = useApp(),
    [result, R] = useState(null),
    [error, E] = useState("");
  useEffect(() => {
    if (id)
      api("/verify/" + encodeURIComponent(id))
        .then(R)
        .catch((e) => E(e.message));
  }, [id]);
  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const input = values(ev.target).id.trim();
        if (input) nav("/verify/" + encodeURIComponent(input));
      }}
    >
      <div className="c1-verify-icon"><Award /></div>
<h1>Verify Certificate</h1>
<p className="c1-verify-description">
  Confirm the authenticity of a UniGo participation certificate.
</p>
      <label>
        Verification ID
        <input name="id" required defaultValue={id} placeholder="Enter verification ID" />
      </label>
      <button>Verify Certificate <ArrowUpRight /></button>
      {id &&
        (result ? (
          <article>
            <h3>Valid certificate</h3>
            <b>{result.student}</b>
            <p>
              {result.event} · {result.college}
            </p>
            {result.start} – {result.end}
            <p>Issued {result.issued.slice(0, 10)}</p>
          </article>
        ) : (
          error || "Checking…"
        ))}
    </form>
  );
}
function Profile() {
  return (
    <div className="c2-profile">
      <ProfileContent />
    </div>
  );
}

function ProfileContent() {
  const { u, run, rows, student, own } = useApp();

  const initials = (u.name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const roleName = String(u.role || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const stats = [
    ...(!student ? [{ label: "Events", value: own.length, icon: "calendar" }] : []),
    { label: "Registrations", value: rows.length, icon: "registration" },
    { label: "Attendance", value: rows.filter((r) => r.checkedIn).length, icon: "attendance" },
    { label: "Certificates", value: rows.filter((r) => r.certificateId).length, icon: "certificate" }
  ];

  function ProfileIcon({ type }) {
    return (
      <svg width="23" height="23" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        {type === "calendar" && <>
          <rect x="3" y="5" width="18" height="16" rx="2"/>
          <path d="M7 3v4M17 3v4M3 10h18"/>
        </>}
        {type === "registration" && <>
          <rect x="5" y="3" width="14" height="18" rx="2"/>
          <path d="M8 8h8M8 12h8M8 16h5"/>
        </>}
        {type === "attendance" && <>
          <circle cx="12" cy="12" r="9"/>
          <path d="m8 12 3 3 5-6"/>
        </>}
        {type === "certificate" && <>
          <circle cx="12" cy="9" r="6"/>
          <path d="m8 14-2 7 6-3 6 3-2-7"/>
        </>}
      </svg>
    );
  }

  return (
    <div className="unigo-profile">
      <p className="up-subtitle">
        Manage your personal information and account details.
      </p>

      <section className="up-account">
        <div className="up-banner">
          <span>UNIGO / MY ACCOUNT</span>
        </div>

        <div className="up-account-body">
          <div className="up-identity">
            <div className="up-avatar">{initials}</div>
            <div className="up-identity-text">
              <h2>{u.name}</h2>
              <p>{u.college} · {roleName}</p>
              <span className={"up-status " + String(u.approval).toLowerCase()}>
                {u.approval}
              </span>
            </div>
          </div>

          <div className="up-stats">
            {stats.map((item) => (
              <div className="up-stat" key={item.label}>
                <ProfileIcon type={item.icon}/>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <form
        className="up-form"
        onSubmit={(ev) => {
          ev.preventDefault();
          run(
            () => api("/profile", "PATCH", values(ev.target)),
            "Profile saved"
          );
        }}
      >
        <div className="up-form-heading">
          <h2>Personal Information</h2>
          <p>View and manage your account information.</p>
        </div>

        <div className="up-fields">
          <label>
            Full name
            <input required name="name"
              defaultValue={u.name} maxLength="100"/>
          </label>

          <label>
            Email address
            <input value={u.email || ""} readOnly/>
          </label>

          <label>
            College
            <input value={u.college || ""} readOnly/>
          </label>

          <label>
            Account role
            <input value={roleName} readOnly/>
          </label>
        </div>

        <div className="up-actions">
          <small>Only your display name can be edited.</small>
          <button type="submit">Save Changes</button>
        </div>
      </form>
    </div>
  );
}
function Directory() {
  const { page: userDirectoryPage } = useApp();

  return userDirectoryPage === "users"
    ? <SuperUsersDirectory />
    : <PreviousDirectory />;
}

function PreviousDirectory() {
  const { page: directoryPage } = useApp();
  if (directoryPage === "requests") return <SuperAdminRequests />;
  return <ExistingDirectory />;
}

function ExistingDirectory() {
  const { page } = useApp();
  return page === "colleges"
    ? <SuperCollegeDirectory />
    : <OriginalDirectory />;
}

function OriginalDirectory() {
  const { users, page, run, events } = useApp(),
    [q, Q] = useState(""),
    [filter, F] = useState("");
  const people = page === "users",
    college = page === "colleges";
  const list = users.filter(
    (a) =>
      (people ||
        (a.role === roles[1] && (!college || a.approval === "APPROVED"))) &&
      matches(q, a.college, a.name, a.email) &&
      (!filter || filter === (people ? a.role : a.approval)),
  );
  return (
    <>
      <div className="filters">
        <Search q={q} set={Q} />
        {!college && (
          <Select
            label={people ? "All roles" : "All statuses"}
            list={people ? roles : ["APPROVED", "PENDING", "REJECTED"]}
            set={F}
            value={filter}
          />
        )}
      </div>
      {list.length ? (
        list.map((a) => (
          <article className="box" key={a.id}>
            <small>
              {a.role} · <Status value={a.approval} />
            </small>
            <h3>{a.college}</h3>
            {a.name} · {a.email}
            {college && (
              <details>
                <summary>Correct college name</summary>
                <form
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const body = values(ev.target);
                    if (
                      confirm(
                        "Update the host name on events and certificates?",
                      )
                    )
                      run(
                        () => api("/review/colleges/" + a.id, "PATCH", body),
                        "College updated",
                      );
                  }}
                >
                  <label>
                    Registered name
                    <input
                      required
                      name="name"
                      maxLength="150"
                      defaultValue={a.college}
                    />
                  </label>
                  <button>Save college</button>
                </form>
              </details>
            )}
            {college && (
              <p>
                Events ·{" "}
                {events
                  .filter((e) => e.organizerId === a.id)
                  .map((e) => e.title)
                  .join(", ") || "None yet"}
              </p>
            )}
            {!people && a.approval === "PENDING" && (
              <div className="row">
                {["APPROVED", "REJECTED"].map((decision) => (
                  <button
                    key={decision}
                    onClick={() =>
                      confirm(decision + " for " + a.college + "?") &&
                      run(
                        () =>
                          api("/review/admins/" + a.id, "PATCH", { decision }),
                        "Application " + decision,
                      )
                    }
                  >
                    {decision === "APPROVED" ? "Approve" : "Reject"}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))
      ) : (
        <Empty />
      )}
    </>
  );
}
function Certificate({ r }) {
  return (
    <div className="c2-certificate">
      <CertificateContent r={r} />
    </div>
  );
}

function CertificateContent({ r }) {
  const { student, u, run } = useApp();
  return (
    <div className="row">
      {r.certificateId && (
        <>
          <span>{r.certificateId}</span>
          <Link to={"/verify/" + r.certificateId}>Verify</Link>
          <a
            href={
              "/api/" + (student ? "student" : "admin") + "/certificate/" + r.id
            }
          >
            Download PDF
          </a>
        </>
      )}
      {!student && r.event.organizerId === u.id && (
        <button
          onClick={() =>
            confirm("Issue certificate for " + r.name + "?") &&
            run(() => api("/admin/issue/" + r.id, "POST"), "Certificate issued")
          }
        >
          {r.certificateId ? "Regenerate" : "Generate"}
        </button>
      )}
    </div>
  );
}
function TicketCard({ r }) {
  return (
    <div className="c2-ticket">
      <TicketCardContent r={r} />
    </div>
  );
}

function TicketCardContent({ r }) {
  const { u } = useApp(),
    [pass, P] = useState(null),
    [error, E] = useState("");
  useEffect(() => {
    api("/student/pass/" + r.id)
      .then(P)
      .catch((e) => E(e.message));
  }, [r.id]);
  return (
    <article className="ticket">
      <div>
        <Logo /> · {r.event.category}
      </div>
      <h2>{r.event.title}</h2>
      <b>
        {u.name} · {u.college}
      </b>
      <p>
        {dates(r.event)} · {r.event.venue}
      </p>
      Registration #{r.id} · {r.checkedIn ? "Checked in" : "Awaiting entry"}
      {pass ? (
        <section>
          <img src={"/api/student/pass/" + r.id + "/qr"} alt="Admission QR" />
          <p>{pass.passId}</p>
          <a className="btn" href={"/api/student/pass/" + r.id + "/ticket"}>
            Download Pass
          </a>
        </section>
      ) : (
        error || "Loading pass…"
      )}
    </article>
  );
}
function Student() {
  return (
    <div className="c2-student">
      <StudentContent />
    </div>
  );
}

function StudentContent() {
  const { rows, page, run, u } = useApp();
  const [q, Q] = useState("");
  const [filter, F] = useState("");

  const isPass = page === "passes";
  const isCert = page === "certificates";

  const certificates = rows.filter((r) => r.certificateId);
  const confirmedCount = rows.filter((r) => confirmed(r)).length;
  const pendingCount = rows.filter((r) => r.paymentStatus === "PENDING").length;
  const rejectedCount = rows.filter((r) => r.paymentStatus === "REJECTED").length;

  const list = rows.filter((r) =>
    matches(
      q,
      r.event.title,
      r.event.college,
      r.paymentStatus,
      r.certificateId
    ) &&
    (isPass ? confirmed(r) : isCert ? r.certificateId : true) &&
    (isPass || isCert || !filter ||
      (filter === "CONFIRMED"
        ? confirmed(r)
        : r.paymentStatus === filter))
  );

  function RecordIcon({ type }) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        {type === "calendar" && <>
          <rect x="3" y="5" width="18" height="16" rx="2"/>
          <path d="M7 3v4M17 3v4M3 10h18"/>
        </>}
        {type === "college" && <>
          <path d="m3 9 9-6 9 6H3ZM3 21h18M6 12v6M12 12v6M18 12v6"/>
        </>}
        {type === "location" && <>
          <path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/>
          <circle cx="12" cy="10" r="2.5"/>
        </>}
        {type === "award" && <>
          <circle cx="12" cy="9" r="6"/>
          <path d="m8 14-2 7 6-3 6 3-2-7"/>
        </>}
        {type === "check" && <>
          <circle cx="12" cy="12" r="9"/>
          <path d="m8 12 3 3 5-6"/>
        </>}
        {type === "download" && <>
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>
        </>}
      </svg>
    );
  }

  if (isPass) {
    return (
      <>
        <div className="filters">
          <Search q={q} set={Q}/>
          <button onClick={() => run(async () => {}, "Records refreshed")}>
            Refresh
          </button>
        </div>
        {list.length ? (
          <div className="unigo-pass-grid">
            {list.map((r) => <TicketCard key={r.id} r={r}/>)}
          </div>
        ) : <Empty/>}
      </>
    );
  }

  return (
    <div className="ur-page">

      <p className="ur-subtitle">
        {isCert
          ? "Celebrate your achievements and access your participation certificates."
          : "Manage your event registrations, payments and participation."}
      </p>

      {isCert ? (
        <section className="ur-achievement">
          <div className="ur-achievement-icon">
            <RecordIcon type="award"/>
          </div>
          <div>
            <span className="ur-eyebrow">YOUR ACHIEVEMENTS</span>
            <h2>{certificates.length} {certificates.length === 1 ? "Certificate" : "Certificates"} earned</h2>
            <p>Your participation. Your progress. Your achievements.</p>
          </div>
        </section>
      ) : (
        <div className="ur-stats">
          {[
            ["Total Registrations", rows.length, "total"],
            ["Confirmed", confirmedCount, "confirmed"],
            ["Pending Payment", pendingCount, "pending"],
            ["Rejected", rejectedCount, "rejected"]
          ].map(([label, value, type]) => (
            <div className={"ur-stat " + type} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="ur-toolbar">
        <div className="ur-search">
          <Search q={q} set={Q}/>
        </div>

        {!isCert && (
          <select aria-label="Filter registration status"
            value={filter} onChange={(e) => F(e.target.value)}>
            <option value="">All statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending payment</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}

        <button type="button"
          onClick={() => run(async () => {}, "Records refreshed")}>
          Refresh
        </button>
      </div>

      <div className="ur-results">
        {list.length} {isCert
          ? (list.length === 1 ? "certificate" : "certificates")
          : (list.length === 1 ? "registration" : "registrations")}
      </div>

      {list.length ? (
        <div className={"ur-grid " + (isCert ? "ur-cert-grid" : "")}>

          {list.map((r) => {
            const state = r.paymentStatus === "REJECTED"
              ? "rejected"
              : confirmed(r)
                ? "confirmed"
                : "pending";

            const statusText = r.paymentStatus === "REJECTED"
              ? "Payment rejected"
              : confirmed(r)
                ? "Confirmed"
                : String(r.paymentStatus || "Pending").replace(/_/g, " ");

            return isCert ? (
              <article className="ur-card ur-cert-card" key={r.id}>

                <div className="ur-cert-preview">
                  <div className="ur-paper">
                    <div className="ur-paper-brand">UniGo</div>
                    <RecordIcon type="award"/>
                    <span>CERTIFICATE OF PARTICIPATION</span>
                    <h3>{u.name}</h3>
                    <small>For participation in</small>
                    <b>{r.event.title}</b>
                    <small>{r.event.college}</small>
                    <div className="ur-paper-line"/>
                    <span className="ur-preview-label">CERTIFICATE PREVIEW</span>
                  </div>
                </div>

                <div className="ur-card-body">
                  <span className="ur-badge confirmed">
                    Certificate issued
                  </span>

                  <h3>{r.event.title}</h3>

                  <div className="ur-detail">
                    <RecordIcon type="college"/>
                    <span>{r.event.college}</span>
                  </div>

                  <div className="ur-detail">
                    <RecordIcon type="calendar"/>
                    <span>{dates(r.event)}</span>
                  </div>

                  <div className="ur-verification">
                    <small>VERIFICATION ID</small>
                    <span>{r.certificateId}</span>
                  </div>

                  <div className="ur-card-actions">
                    <Link className="ur-outline"
                      to={"/verify/" + r.certificateId}>
                      Verify
                    </Link>
                    <a className="ur-primary"
                      href={"/api/student/certificate/" + r.id}>
                      <RecordIcon type="download"/>
                      Download PDF
                    </a>
                  </div>
                </div>
              </article>
            ) : (
              <article className="ur-card ur-registration" key={r.id}>
                <div className="ur-card-body">

                  <div className="ur-card-top">
                    <span className="ur-category">{r.event.category}</span>
                    <span className={"ur-badge " + state}>{statusText}</span>
                  </div>

                  <h3>
                    <Link to={"/event/" + r.event.id}>{r.event.title}</Link>
                  </h3>

                  <div className="ur-detail">
                    <RecordIcon type="college"/>
                    <span>{r.event.college}</span>
                  </div>

                  <div className="ur-detail">
                    <RecordIcon type="calendar"/>
                    <span>{dates(r.event)}</span>
                  </div>

                  <div className="ur-detail">
                    <RecordIcon type="location"/>
                    <span>{r.event.venue}</span>
                  </div>

                  <div className="ur-record-info">
                    <div>
                      <small>REGISTRATION</small>
                      <b>#{r.id}</b>
                    </div>
                    <div>
                      <small>ATTENDANCE</small>
                      <b>{r.checkedIn ? "Checked in" : "Not checked in"}</b>
                    </div>
                    <div>
                      <small>REGISTERED ON</small>
                      <b>{String(r.registeredAt || "").slice(0, 10) || "-"}</b>
                    </div>
                    <div>
                      <small>PAYMENT</small>
                      <b>{String(r.paymentStatus || "").replace(/_/g, " ")}</b>
                    </div>
                  </div>

                  {r.paymentReference && (
                    <p className="ur-reference">
                      Payment reference: {r.paymentReference}
                    </p>
                  )}

                  <div className="ur-card-actions">
                    <Link className="ur-outline"
                      to={"/event/" + r.event.id}>
                      View Event
                    </Link>

                    {r.paymentStatus === "REJECTED" &&
                      !r.event.registrationClosed && (
                        <Link className="ur-primary"
                          to={"/event/" + r.event.id}>
                          Resubmit Payment
                        </Link>
                    )}

                    {r.certificateId ? (
                      <Link className="ur-primary" to="/certificates">
                        View Certificates
                      </Link>
                    ) : confirmed(r) ? (
                      <Link className="ur-primary" to="/passes">
                        My Passes
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ur-empty">
          <RecordIcon type={isCert ? "award" : "calendar"}/>
          <h3>{isCert ? "No certificates found" : "No registrations found"}</h3>
          <p>{q || (!isCert && filter)
            ? "Try changing your search or filters."
            : isCert
              ? "Your issued participation certificates will appear here."
              : "Explore upcoming events and register to get started."}</p>
          {!isCert && <Link className="ur-primary" to="/explore">Explore Events</Link>}
        </div>
      )}
    </div>
  );
}
function Records() {
  const { superuser, page } = useApp();

  return superuser && page === "reports"
    ? <UniGoSuperReportsWorkspace/>
    : <UniGoReportsPreviousRecords/>;
}

function UniGoReportsPreviousRecords() {
  const { superuser, page } = useApp();

  return superuser && page === "registrations"
    ? <UniGoSuperRegistrationDirectory/>
    : <UniGoPreviousRegistrationRecords/>;
}

function UniGoPreviousRegistrationRecords() {
  const { superuser, page } = useApp();

  return superuser && page === "certificates"
    ? <SuperCertificateDirectory/>
    : <ExistingPlatformRecords/>;
}

function ExistingPlatformRecords() {
  const { rows, events, own, superuser, page, id, users, load, N } = useApp();
  const attendance = page === "attendance",
    cert = page === "certificates",
    report = ["reports", "overview"].includes(page);
  const options = superuser && !attendance ? events : own;
  const [event, S] = useState(
      id ||
        (attendance
          ? String(own.find((e) => e.ongoing)?.id || own[0]?.id || "")
          : ""),
    ),
    [q, Q] = useState(""),
    [filter, F] = useState("");
  const [current, setCurrent] = useState(1);
  const perPage = 10;
  const scope = options.filter((e) => !event || e.id == event);
  const all = rows.filter((r) => scope.some((e) => e.id === r.event.id));
  const list = all.filter(
    (r) =>
      matches(
        q,
        r.id,
        r.name,
        r.college,
        r.email,
        r.event.title,
        r.paymentReference,
        r.certificateId,
      ) &&
      (!cert || (r.checkedIn && r.event.closed && confirmed(r))) &&
      (!attendance || r.checkedIn) &&
      (!filter ||
        filter ===
          (cert ? (r.certificateId ? "Issued" : "Eligible") : r.paymentStatus)),
  );
  useEffect(() => {
    if (attendance || cert) {
      const t = setInterval(() => load().catch((e) => N(e.message)), 15000);
      return () => clearInterval(t);
    }
  }, []);
  const eligible = all.filter((r) =>
    r.checkedIn && r.event.closed && confirmed(r));
  const valid = all.filter(confirmed);
  const present = valid.filter((r) => r.checkedIn);
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const activePage = Math.min(current, totalPages);

  useEffect(() => {
    setCurrent(1);
  }, [q, event, filter, page]);

  return (
    <>
      {!superuser && !report && (
        <div className="av-record-heading av-compact-heading">
          <p>{attendance
            ? "Scan event passes and monitor student attendance."
            : cert
              ? "Issue and manage verified participation certificates."
              : "Manage student registrations and verify event payments."}</p>
          <Metrics data={attendance ? {
            Confirmed: valid.length,
            "Checked in": present.length,
            Remaining: valid.length - present.length,
            "Attendance rate": (valid.length
              ? Math.round(100 * present.length / valid.length) : 0) + "%"
          } : cert ? {
            "Eligible students": eligible.length,
            Issued: eligible.filter((r) => r.certificateId).length,
            "Pending certificates": eligible.filter((r) => !r.certificateId).length
          } : {
            Registrations: all.length,
            Confirmed: valid.length,
            "Pending payments": all.filter((r) => r.paymentStatus === "PENDING").length,
            Rejected: all.filter((r) => r.paymentStatus === "REJECTED").length
          }}/>
        </div>
      )}
      {!superuser && cert && (
        <div className="av-notice">
          Certificate eligibility: confirmed registration, verified attendance and a completed event.
        </div>
      )}
      <div className="filters">
        <select
          aria-label="Event"
          value={event}
          onChange={(ev) => S(ev.target.value)}
        >
          {!attendance && <option value="">All events</option>}
          {options.map((e) => (
            <option value={e.id} key={e.id}>
              {e.title}
            </option>
          ))}
        </select>
        {!report && (
          <>
            <Search q={q} set={Q} />
            <Select
              label="All statuses"
              list={
                cert
                  ? ["Issued", "Eligible"]
                  : ["NOT_REQUIRED", "PENDING", "VERIFIED", "REJECTED"]
              }
              value={filter}
              set={F}
            />
          </>
        )}
      </div>
      {attendance &&
        (event ? (
          <div className={superuser ? "av-attendance-grid sa-attendance-grid" : "av-attendance-grid"}>
            <div className="av-scanner-panel">
              {attendance && (
                <div className="av-scanner-heading">
                  <div className="av-scanner-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24"
                      fill="none" stroke="currentColor" strokeWidth="1.8"
                      strokeLinecap="round">
                      <path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5M4 12h16"/>
                    </svg>
                  </div>
                  <div>
                    <h3>QR Attendance Scanner</h3>
                    <p>Scan a student pass using your camera, upload an image or enter the pass ID manually.</p>
                  </div>
                </div>
              )}
              <Scanner
                key={event}
                event={event}
                load={load}
                count={all.filter((r) => r.checkedIn).length}
              />
            </div>
            {attendance && (
              <section className="av-recent">
                <div className="av-attendance-progress">
                  <div className="av-progress-heading">
                    <b>Attendance progress</b>
                    <strong>{valid.length ? Math.round(present.length / valid.length * 100) : 0}%</strong>
                  </div>
                  <div className="av-progress-track" role="progressbar"
                    aria-label="Attendance progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={valid.length ? Math.round(present.length / valid.length * 100) : 0}>
                    <div style={{width: (valid.length ? present.length / valid.length * 100 : 0) + "%"}}/>
                  </div>
                  <small>{present.length} of {valid.length} confirmed students checked in</small>
                </div>
                <h3>Recent Check-ins</h3>
                <p>Latest attendance activity for this event.</p>
                {[...present]
                  .sort((a,b) => String(b.checkedIn).localeCompare(String(a.checkedIn)))
                  .slice(0,5).map((r) => (
                    <div className="av-checkin" key={r.id}>
                      <span className="av-checkmark">✓</span>
                      <div>
                        <b>{r.name}</b>
                        <small>{String(r.checkedIn).replace("T"," ").slice(0,19)}</small>
                      </div>
                    </div>
                  ))}
                {!present.length && <p>No check-ins yet.</p>}
              </section>
            )}
          </div>
        ) : (
          <Empty />
        ))}
      {report ? (
        <Reports
          rows={all}
          events={scope}
          users={users}
          table={(items) => <Table rows={items} />}
          overview={page === "overview"}
          collegeAdmin={!superuser}
        />
      ) : (
        <>
          {!superuser && (
            <div className="av-table-heading">
              <h3>{attendance ? "Attendance records" :
                cert ? "Certificate records" : "Student registrations"}</h3>
              <span>{list.length} records</span>
            </div>
          )}
          <Table rows={superuser ? list :
            list.slice((activePage - 1) * perPage, activePage * perPage)}/>
          {!superuser && list.length > perPage && (
            <div className="av-pagination">
              <button disabled={activePage === 1}
                onClick={() => setCurrent(activePage - 1)}>Previous</button>
              <span>Page {activePage} of {totalPages}</span>
              <button disabled={activePage === totalPages}
                onClick={() => setCurrent(activePage + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
function Table({ rows }) {
  const { page, u, run } = useApp();
  return !rows.length ? (
    <Empty />
  ) : (
    <div className="table">
      <table>
        <thead>
          <tr>
            {[
              "Registration",
              "Student",
              "Event",
              "Payment",
              "Check-in (IST)",
              "Certificate",
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                #{r.id}
                <br />
                {r.registeredAt.slice(0, 10)}
              </td>
              <td>
                <b>{r.name}</b>
                <br />
                {r.email}
                <br />
                {r.college}
              </td>
              <td>{r.event.title}</td>
              <td>
                <Status value={r.paymentStatus} />
                <br />
                {r.paymentReference}
                {page === "registrations" && u.role === "COLLEGE_ADMIN" && (
                  <div className="av-fee">
                    {r.event.paid ? "₹" + r.event.fee : "Free entry"}
                  </div>
                )}
                {page === "registrations" &&
                  r.event.organizerId === u.id &&
                  r.paymentStatus === "PENDING" &&
                  ["VERIFIED", "REJECTED"].map((decision) => (
                    <button
                      key={decision}
                      onClick={() =>
                        confirm(
                          "Mark " + r.paymentReference + " " + decision + "?",
                        ) &&
                        run(
                          () =>
                            api(
                              "/admin/events/" +
                                r.event.id +
                                "/participants/" +
                                r.id +
                                "/payment",
                              "PATCH",
                              { decision },
                            ),
                          "Payment " + decision,
                        )
                      }
                    >
                      {decision === "VERIFIED" ? "Verify" : "Reject"}
                    </button>
                  ))}
              </td>
              <td>{r.checkedIn?.replace("T", " ").slice(0, 19) || "—"}</td>
              <td>
                {r.certificateId
                  ? "Issued"
                  : r.checkedIn && r.event.closed
                    ? "Eligible"
                    : "—"}
                {r.checkedIn && r.event.closed && <Certificate r={r} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export { Metrics, confirmed, phase };

function SuperAdminWelcome() {
  const { users, events, rows, u } = useApp();

  const actions = [
    ["requests", "Admin approvals", "Review administrator applications", "clipboard"],
    ["colleges", "Manage colleges", "Explore registered institutions", "school"],
    ["users", "Manage users", "Monitor platform accounts", "users"],
    ["reports", "View reports", "Explore analytics and exports", "chart"]
  ];

  return (
    <div className="sa-overview">
      <section className="sa-hero">
        <div className="sa-hero-content">
          <div className="sa-eyebrow">
            <span className="sa-live-dot"/>
            UNIGO PLATFORM ADMINISTRATION
          </div>
          <h2>Welcome back, {u?.name || "Admin"}.</h2>
          <p>Connecting colleges. Empowering students.
            Managing every experience from one place.</p>
          <div className="sa-hero-actions">
            <Link to="/requests" className="sa-primary">
              Review requests <span aria-hidden="true">&#8599;</span>
            </Link>
            <Link to="/reports" className="sa-secondary">
              View reports
            </Link>
          </div>
        </div>
      </section>

      <div className="sa-section-heading">
        <div>
          <h2>Quick actions</h2>
          <p>Everything you need to manage UniGo.</p>
        </div>
        <span className="sa-live-label">Platform workspace</span>
      </div>

      <div className="sa-quick-grid">
        {actions.map(([route, title, desc, icon]) => (
          <Link className="sa-quick-card" key={route} to={"/" + route}>
            <div className="sa-action-icon">
              <SuperAdminIcon name={icon}/>
            </div>
            <div className="sa-action-text">
              <strong>{title}</strong>
              <small>{desc}</small>
            </div>
            <span className="sa-arrow" aria-hidden="true">&#8599;</span>
          </Link>
        ))}
      </div>

      <div className="sa-section-heading sa-performance-heading">
        <div>
          <h2>Platform performance</h2>
          <p>Monitor registrations, attendance and event activity.</p>
        </div>
      </div>
    </div>
  );
}

function SuperAdminIcon({name}) {
  const paths = {
    clipboard: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6",
    school: "M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6M9 10h.01M15 10h.01",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8",
    chart: "M3 3v18h18M8 16v-5M13 16V7M18 16V4",
    dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    calendar: "M3 6h18v15H3zM7 3v6M17 3v6M3 11h18",
    scan: "M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5M4 12h16",
    award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12M8 14l-2 8 6-3 6 3-2-8",
    records: "M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"
  };

  return (
    <svg width="21" height="21" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.dashboard}/>
    </svg>
  );
}

function SuperCollegeDirectory() {
  const { users, events, run } = useApp();
  const [q, Q] = useState("");
  const [filter, F] = useState("");
  const [sort, S] = useState("name");

  const colleges = users.filter(
    a => a.role === roles[1] && a.approval === "APPROVED"
  ).map(a => ({
    ...a,
    collegeEvents: events.filter(e => e.organizerId === a.id)
  }));

  const eventCount = colleges.reduce(
    (total, a) => total + a.collegeEvents.length, 0
  );

  const list = colleges.filter(a =>
    matches(q, a.college, a.name, a.email) &&
    (!filter ||
      (filter === "active" && a.collegeEvents.length > 0) ||
      (filter === "empty" && a.collegeEvents.length === 0))
  ).sort((a,b) =>
    sort === "events"
      ? b.collegeEvents.length - a.collegeEvents.length
      : (a.college || "").localeCompare(b.college || "")
  );

  const stats = [
    ["school", colleges.length, "Registered colleges"],
    ["shield", colleges.length, "Approved administrators"],
    ["calendar", eventCount, "Assigned events"]
  ];

  return (
    <section className="sc-directory">

      <div className="sc-intro">
        <div>
          <span className="sc-eyebrow">PLATFORM DIRECTORY</span>
          <h2>Connected institutions</h2>
          <p>Manage registered colleges, administrators and their events.</p>
        </div>
        <div className="sc-intro-icon">
          <SCIcon name="school"/>
        </div>
      </div>

      <div className="sc-stats">
        {stats.map(([icon, count, label]) => (
          <div className="sc-stat" key={label}>
            <div className="sc-stat-icon">
              <SCIcon name={icon}/>
            </div>
            <div>
              <strong>{count}</strong>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="sc-toolbar">
        <label className="sc-search">
          <span>Search institutions</span>
          <div className="sc-search-field">
            <SCIcon name="search"/>
            <input
              value={q}
              onChange={e => Q(e.target.value)}
              placeholder="College or administrator..."
            />
          </div>
        </label>

        <label>
          <span>Event activity</span>
          <select value={filter} onChange={e => F(e.target.value)}>
            <option value="">All colleges</option>
            <option value="active">With events</option>
            <option value="empty">No events yet</option>
          </select>
        </label>

        <label>
          <span>Sort by</span>
          <select value={sort} onChange={e => S(e.target.value)}>
            <option value="name">College name (A-Z)</option>
            <option value="events">Most events</option>
          </select>
        </label>
      </div>

      <div className="sc-list-heading">
        <h3>Registered institutions</h3>
        <span>{list.length} of {colleges.length} colleges</span>
      </div>

      {list.length ? (
        <div className="sc-grid">
          {list.map(a => (
            <article className="sc-card" key={a.id}>

              <div className="sc-card-top">
                <div className="sc-school-icon">
                  <SCIcon name="school"/>
                </div>
                <span className="sc-approved">
                  <SCIcon name="check"/> Approved
                </span>
              </div>

              <h3>{a.college}</h3>

              <div className="sc-admin">
                <div className="sc-avatar">
                  {(a.name || "Admin").trim().split(/\s+/)
                    .slice(0,2).map(n => n[0]).join("").toUpperCase()}
                </div>
                <div className="sc-admin-info">
                  <small>College administrator</small>
                  <strong>{a.name}</strong>
                  <span>{a.email}</span>
                </div>
              </div>

              <div className="sc-event-count">
                <SCIcon name="calendar"/>
                <span>Total events</span>
                <strong>{a.collegeEvents.length}</strong>
              </div>

              <div className="sc-card-actions">

                <details className="sc-details">
                  <summary>
                    <SCIcon name="list"/>
                    View events
                    <SCIcon name="chevron"/>
                  </summary>

                  <div className="sc-event-list">
                    {a.collegeEvents.length ? (
                      a.collegeEvents.map(e => (
                        <Link
                          key={e.id}
                          to={"/event/" + e.id}
                          className="sc-event-link"
                        >
                          <SCIcon name="calendar"/>
                          <span>{e.title}</span>
                          <SCIcon name="arrow"/>
                        </Link>
                      ))
                    ) : (
                      <p>No events have been created yet.</p>
                    )}
                  </div>
                </details>

                <details className="sc-details sc-edit">
                  <summary>
                    <SCIcon name="edit"/>
                    Edit college
                    <SCIcon name="chevron"/>
                  </summary>

                  <form onSubmit={ev => {
                    ev.preventDefault();
                    const body = values(ev.target);

                    if (confirm(
                      "Update the host name on events and certificates?"
                    )) {
                      run(
                        () => api(
                          "/review/colleges/" + a.id,
                          "PATCH",
                          body
                        ),
                        "College updated"
                      );
                    }
                  }}>
                    <label>
                      Registered college name
                      <input
                        required
                        name="name"
                        maxLength="150"
                        defaultValue={a.college}
                      />
                    </label>

                    <p>Changes also update the host name on associated events and certificates.</p>

                    <button type="submit">
                      Save changes
                    </button>
                  </form>
                </details>

              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="sc-empty">
          <SCIcon name="search"/>
          <h3>No colleges found</h3>
          <p>Try a different search or change your filters.</p>
          <button onClick={() => {
            Q("");
            F("");
            S("name");
          }}>Clear filters</button>
        </div>
      )}
    </section>
  );
}

function SCIcon({name}) {
  const paths = {
    school: "M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6M9 11h.01M15 11h.01",
    shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4",
    calendar: "M3 6h18v15H3zM7 3v6M17 3v6M3 11h18",
    search: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
    check: "M5 12l4 4L19 6",
    edit: "M12 20H4v-8L16 2l6 6-10 12zM13 5l6 6",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    chevron: "M6 9l6 6 6-6",
    arrow: "M7 17L17 7M7 7h10v10"
  };

  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.school}/>
    </svg>
  );
}

function SuperAdminRequests() {
  const { users, events, run } = useApp();
  const [q, Q] = useState("");
  const [filter, F] = useState("ALL");

  const applicants = users.filter(a => a.role === roles[1]);

  const counts = {
    ALL: applicants.length,
    PENDING: applicants.filter(a => a.approval === "PENDING").length,
    APPROVED: applicants.filter(a => a.approval === "APPROVED").length,
    REJECTED: applicants.filter(a => a.approval === "REJECTED").length
  };

  const tabs = [
    ["ALL", "All applications", "users"],
    ["PENDING", "Pending review", "clock"],
    ["APPROVED", "Approved", "check"],
    ["REJECTED", "Rejected", "close"]
  ];

  const list = applicants.filter(a =>
    matches(q, a.college, a.name, a.email) &&
    (filter === "ALL" || a.approval === filter)
  ).sort((a,b) =>
    Number(b.approval === "PENDING") -
    Number(a.approval === "PENDING")
  );

  function review(a, decision) {
    if (confirm(
      (decision === "APPROVED" ? "Approve" : "Reject") +
      " the administrator application for " + a.college + "?"
    )) {
      run(
        () => api("/review/admins/" + a.id, "PATCH", { decision }),
        "Application " + decision
      );
    }
  }

  return (
    <section className="sr-directory">

      <div className="sr-intro">
        <div>
          <small>PLATFORM ADMINISTRATION</small>
          <h2>Administrator approvals</h2>
          <p>Review college administrator applications and manage platform access.</p>
        </div>
        <div className="sr-intro-icon">
          <SRIcon name="shield"/>
        </div>
      </div>

      <div className="sr-stats">
        {tabs.map(([value, label, icon]) => (
          <button
            type="button"
            key={value}
            className={"sr-stat sr-" + value.toLowerCase() +
              (filter === value ? " sr-selected" : "")}
            onClick={() => F(value)}
            aria-pressed={filter === value}
          >
            <div className="sr-stat-top">
              <span className="sr-stat-icon">
                <SRIcon name={icon}/>
              </span>
              <SRIcon name="arrow"/>
            </div>
            <strong>{counts[value]}</strong>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {counts.PENDING === 0 && (
        <div className="sr-notice">
          <span className="sr-notice-icon">
            <SRIcon name="check"/>
          </span>
          <div>
            <strong>You are all caught up!</strong>
            <p>There are no administrator applications awaiting review.</p>
          </div>
        </div>
      )}

      <div className="sr-toolbar">
        <div className="sr-tabs">
          {tabs.map(([value, label]) => (
            <button
              type="button"
              key={value}
              onClick={() => F(value)}
              aria-pressed={filter === value}
              className={filter === value ? "sr-active" : ""}
            >
              {value === "ALL" ? "All" :
               value === "PENDING" ? "Pending" : label}
              <span>{counts[value]}</span>
            </button>
          ))}
        </div>

        <div className="sr-search">
          <SRIcon name="search"/>
          <input
            aria-label="Search administrator applications"
            value={q}
            onChange={e => Q(e.target.value)}
            placeholder="Search applications..."
          />
        </div>
      </div>

      <div className="sr-list-heading">
        <h3>Administrator applications</h3>
        <span>{list.length} of {applicants.length} applications</span>
      </div>

      {list.length ? (
        <div className="sr-grid">
          {list.map(a => {
            const totalEvents = events.filter(
              e => e.organizerId === a.id
            ).length;

            return (
              <article className="sr-card" key={a.id}>

                <div className="sr-card-top">
                  <div className="sr-school">
                    <SRIcon name="school"/>
                  </div>

                  <span className={"sr-status sr-" +
                    (a.approval || "").toLowerCase()}>
                    <SRIcon name={
                      a.approval === "APPROVED" ? "check" :
                      a.approval === "REJECTED" ? "close" : "clock"
                    }/>
                    {a.approval === "APPROVED" ? "Approved" :
                     a.approval === "REJECTED" ? "Rejected" :
                     a.approval === "PENDING" ? "Pending review" :
                     a.approval}
                  </span>
                </div>

                <h3>{a.college}</h3>

                <div className="sr-person">
                  <div className="sr-avatar">
                    {(a.name || "Admin").trim().split(/\s+/)
                      .slice(0,2).map(n => n[0])
                      .join("").toUpperCase()}
                  </div>
                  <div className="sr-person-info">
                    <small>Administrator applicant</small>
                    <strong>{a.name}</strong>
                    <span>{a.email}</span>
                  </div>
                </div>

                <div className="sr-role">
                  <SRIcon name="shield"/>
                  <span>Requested role</span>
                  <strong>College Admin</strong>
                </div>

                {a.approval === "PENDING" ? (
                  <div className="sr-actions">
                    <button
                      type="button"
                      className="sr-approve"
                      onClick={() => review(a, "APPROVED")}
                    >
                      <SRIcon name="check"/> Approve
                    </button>
                    <button
                      type="button"
                      className="sr-reject"
                      onClick={() => review(a, "REJECTED")}
                    >
                      <SRIcon name="close"/> Reject
                    </button>
                  </div>
                ) : a.approval === "APPROVED" ? (
                  <div className="sr-card-footer">
                    <span>
                      <SRIcon name="check"/> Access granted
                    </span>
                    <small>{totalEvents} events</small>
                  </div>
                ) : (
                  <div className="sr-card-footer sr-denied">
                    <span>
                      <SRIcon name="close"/> Access not granted
                    </span>
                  </div>
                )}

              </article>
            );
          })}
        </div>
      ) : (
        <div className="sr-empty">
          <div className="sr-empty-icon">
            <SRIcon name={filter === "PENDING" ? "check" : "search"}/>
          </div>
          <h3>{filter === "PENDING" && !q
            ? "No pending applications"
            : "No matching applications"}</h3>
          <p>{filter === "PENDING" && !q
            ? "New administrator requests will appear here."
            : "Try another search or select a different status."}</p>
          <button onClick={() => {
            Q("");
            F("ALL");
          }}>View all applications</button>
        </div>
      )}

    </section>
  );
}

function SRIcon({name}) {
  const paths = {
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    check: "M5 12l4 4L19 6",
    close: "M6 6l12 12M18 6L6 18",
    arrow: "M7 17L17 7M7 7h10v10",
    search: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
    school: "M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6",
    shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4"
  };

  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.shield}/>
    </svg>
  );
}

function SuperEventsWorkspace(props) {
  const { events } = useApp();

  const [query, setQuery] = useState("");

  const stats = [
    ["Total events", events.length, "calendar", "all"],
    ["Upcoming", events.filter(e => phase(e) === "Upcoming").length, "clock", "upcoming"],
    ["Ongoing", events.filter(e => phase(e) === "Ongoing").length, "activity", "ongoing"],
    ["Completed", events.filter(e => phase(e) === "Completed").length, "check", "completed"]
  ];

  return (
    <section className="se-workspace">

      <div className="se-intro">
        <div>
          <small>PLATFORM EVENT MANAGEMENT</small>
          <h2>Every event. One workspace.</h2>
          <p>Monitor campus events across all registered institutions.</p>
          <Link to="/new" className="se-create">
            <SEIcon name="plus"/> Create event
          </Link>
        </div>
        <div className="se-intro-icon">
          <SEIcon name="calendar"/>
        </div>
      </div>

      <div className="se-stats">
        {stats.map(([label,count,icon,type]) => (
          <article className={"se-stat se-" + type} key={label}>
            <span className="se-stat-icon">
              <SEIcon name={icon}/>
            </span>
            <div>
              <strong>{count}</strong>
              <small>{label}</small>
            </div>
          </article>
        ))}
      </div>

      <div className="se-section-heading">
        <div>
          <h3>Platform events</h3>
          <p>Browse and monitor events across colleges.</p>
        </div>
        <span>{events.length} total events</span>
      </div>

      <div className="se-search">
        <SEIcon name="search"/>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search events, colleges or venues..."
          aria-label="Search platform events"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")}>
            Clear
          </button>
        )}
      </div>

      <SuperEventsContent query={query}>
        <ExistingExplore {...props}/>
      </SuperEventsContent>

    </section>
  );
}

function SuperEventsContent({query, children}) {
  const { events } = useApp();

  const root = React.useRef(null);

  React.useEffect(() => {
    const container = root.current;
    if (!container) return;

    function decorate() {
      const links = Array.from(
        container.querySelectorAll('a[href*="/event/"]')
      );

      const processed = new Set();

      links.forEach(link => {
        const match = link.getAttribute("href")
          ?.match(/\/event\/(\d+)/);

        if (!match) return;

        const event = events.find(e => String(e.id) === match[1]);

        if (!event) return;

        const card = link.closest("article");

        if (!card || processed.has(card)) return;

        processed.add(card);

        card.classList.add("se-event-card");

        if (card.parentElement) {
          card.parentElement.classList.add("se-event-grid");
        }

        card.hidden = !matches(
          query,
          event.title,
          event.college,
          event.venue,
          event.category
        );

        let cover = card.querySelector(".se-event-cover");

        if (!cover && !card.querySelector("img")) {
          cover = document.createElement("div");
          cover.className = "se-event-cover";

          const img = document.createElement("img");
          img.src = photo(event);
          img.alt = event.title;
          img.loading = "lazy";

          const badge = document.createElement("span");
          badge.className = "se-phase " + phase(event).toLowerCase();
          badge.textContent = phase(event);

          cover.append(img,badge);
          card.prepend(cover);
        }

        if (cover) {
          const img = cover.querySelector("img");
          const badge = cover.querySelector(".se-phase");

          if (img && img.getAttribute("src") !== photo(event)) {
            img.src = photo(event);
          }

          if (badge) {
            const current = phase(event);
            if (badge.textContent !== current) {
              badge.textContent = current;
              badge.className = "se-phase " + current.toLowerCase();
            }
          }
        }
      });
    }

    decorate();

    const observer = new MutationObserver(decorate);

    observer.observe(container,{
      childList:true,
      subtree:true
    });

    return () => observer.disconnect();

  },[events,query]);

  return (
    <div className="se-existing" ref={root}>
      {children}
    </div>
  );
}

function SEIcon({name}) {
  const paths = {
    calendar:"M3 6h18v15H3zM7 3v6M17 3v6M3 11h18",
    clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    activity:"M2 12h5l3-8 4 16 3-8h5",
    check:"M5 12l4 4L19 6",
    plus:"M12 5v14M5 12h14",
    search:"M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0"
  };

  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.calendar}/>
    </svg>
  );
}

function SuperUsersDirectory() {
  const { users } = useApp();

  const [q,Q] = useState("");
  const [role,R] = useState("");
  const [status,T] = useState("");
  const [college,C] = useState("");
  const [sort,S] = useState("name");

  const roleNames = {
    STUDENT: "Student",
    COLLEGE_ADMIN: "College Admin",
    SUPER_ADMIN: "Super Admin"
  };

  const stats = [
    ["", "Total users", users.length, "users"],
    ["STUDENT", "Students",
      users.filter(u => u.role === "STUDENT").length, "student"],
    ["COLLEGE_ADMIN", "College admins",
      users.filter(u => u.role === "COLLEGE_ADMIN").length, "school"],
    ["SUPER_ADMIN", "Super admins",
      users.filter(u => u.role === "SUPER_ADMIN").length, "shield"]
  ];

  const colleges = [...new Set(
    users.map(u => u.college).filter(Boolean)
  )].sort();

  const list = users.filter(u =>
    matches(q,u.name,u.email,u.college,roleNames[u.role]) &&
    (!role || u.role === role) &&
    (!status || u.approval === status) &&
    (!college || u.college === college)
  ).sort((a,b) =>
    sort === "college"
      ? (a.college || "").localeCompare(b.college || "")
      : sort === "role"
        ? (a.role || "").localeCompare(b.role || "")
        : (a.name || "").localeCompare(b.name || "")
  );

  function reset() {
    Q("");
    R("");
    T("");
    C("");
    S("name");
  }

  return (
    <section className="su-directory">

      <div className="su-intro">
        <div>
          <small>PLATFORM USER MANAGEMENT</small>
          <h2>People behind UniGo.</h2>
          <p>Monitor registered students, college administrators and platform accounts.</p>
        </div>
        <div className="su-intro-icon">
          <SUIcon name="users"/>
        </div>
      </div>

      <div className="su-stats">
        {stats.map(([value,label,count,icon]) => (
          <button
            type="button"
            key={label}
            className={"su-stat" +
              (role === value ? " su-selected" : "")}
            onClick={() => R(value)}
            aria-pressed={role === value}
          >
            <div className="su-stat-top">
              <span className="su-stat-icon">
                <SUIcon name={icon}/>
              </span>
              <SUIcon name="arrow"/>
            </div>
            <strong>{count}</strong>
            <small>{label}</small>
          </button>
        ))}
      </div>

      <section className="su-panel">

        <div className="su-panel-heading">
          <div>
            <h3>User directory</h3>
            <p>View and filter registered platform accounts.</p>
          </div>
          <span>{list.length} of {users.length} users</span>
        </div>

        <div className="su-search">
          <SUIcon name="search"/>
          <input
            aria-label="Search users"
            value={q}
            onChange={e => Q(e.target.value)}
            placeholder="Search name, email or college..."
          />
          {q && (
            <button type="button" onClick={() => Q("")}>
              Clear
            </button>
          )}
        </div>

        <div className="su-filters">

          <label>
            Role
            <select value={role} onChange={e => R(e.target.value)}>
              <option value="">All roles</option>
              {Object.entries(roleNames).map(([value,label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label>
            College
            <select value={college} onChange={e => C(e.target.value)}>
              <option value="">All colleges</option>
              {colleges.map(name => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>

          <label>
            Approval status
            <select value={status} onChange={e => T(e.target.value)}>
              <option value="">All statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </label>

          <label>
            Sort by
            <select value={sort} onChange={e => S(e.target.value)}>
              <option value="name">Name (A-Z)</option>
              <option value="college">College</option>
              <option value="role">Role</option>
            </select>
          </label>

          <button type="button" className="su-reset" onClick={reset}>
            Reset
          </button>

        </div>

        {list.length ? (
          <div className="su-table-wrap">
            <table className="su-table">

              <thead>
                <tr>
                  <th>User</th>
                  <th>Institution</th>
                  <th>Role</th>
                  <th>Approval status</th>
                </tr>
              </thead>

              <tbody>
                {list.map(a => (
                  <tr key={a.id}>

                    <td>
                      <div className="su-person">
                        <span className={"su-avatar " +
                          (a.role || "").toLowerCase()}>
                          {(a.name || "User").trim().split(/\s+/)
                            .slice(0,2).map(n => n[0])
                            .join("").toUpperCase()}
                        </span>

                        <div className="su-person-info">
                          <strong>{a.name}</strong>
                          <small>{a.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="su-college">
                        <SUIcon name="school"/>
                        <span>{a.college || "Not specified"}</span>
                      </div>
                    </td>

                    <td>
                      <span className={"su-role " +
                        (a.role || "").toLowerCase()}>
                        <SUIcon name={
                          a.role === "SUPER_ADMIN" ? "shield" :
                          a.role === "COLLEGE_ADMIN" ? "school" :
                          "student"
                        }/>
                        {roleNames[a.role] || a.role}
                      </span>
                    </td>

                    <td>
                      <span className={"su-status " +
                        (a.approval || "").toLowerCase()}>
                        <span className="su-dot"/>
                        {a.approval === "APPROVED" ? "Approved" :
                         a.approval === "PENDING" ? "Pending" :
                         a.approval === "REJECTED" ? "Rejected" :
                         a.approval || "Unknown"}
                      </span>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        ) : (
          <div className="su-empty">
            <div className="su-empty-icon">
              <SUIcon name="search"/>
            </div>
            <h3>No matching users</h3>
            <p>Try another search or adjust your filters.</p>
            <button type="button" onClick={reset}>
              Clear filters
            </button>
          </div>
        )}

        <div className="su-panel-footer">
          Showing {list.length} of {users.length} registered users
        </div>

      </section>

      <div className="su-note">
        <SUIcon name="shield"/>
        <p>
          Administrator access requests are managed separately in
          <Link to="/requests"> Admin Requests.</Link>
        </p>
      </div>

    </section>
  );
}

function SUIcon({name}) {
  const paths = {
    users:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8",
    student:"M2 10l10-5 10 5-10 5zM6 12v5c4 3 8 3 12 0v-5M22 10v7",
    school:"M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6",
    shield:"M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4",
    search:"M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
    arrow:"M7 17L17 7M7 7h10v10"
  };

  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.users}/>
    </svg>
  );
}

function SuperCertificateDirectory() {
  return (
    <div className="unigo-certificate-polish">
      <UniGoCertificatePolishedContent/>
    </div>
  );
}

function UniGoCertificatePolishedContent() {
  const { rows, events } = useApp();

  const [q,Q] = useState("");
  const [event,E] = useState("");
  const [status,S] = useState("");
  const [copied,C] = useState("");

  const eligible = rows.filter(r =>
    r.checkedIn && r.event.closed && confirmed(r)
  );

  const issued = eligible.filter(r => r.certificateId);
  const pending = eligible.filter(r => !r.certificateId);

  const list = eligible.filter(r =>
    (!event || String(r.event.id) === event) &&
    (!status || status === (r.certificateId ? "Issued" : "Eligible")) &&
    matches(q,r.name,r.email,r.college,r.event.title,r.certificateId)
  );

  async function copyId(value) {
    try {
      await navigator.clipboard.writeText(value);
      C(value);
    } catch {
      window.prompt("Copy certificate ID",value);
    }
  }

  const stats = [
    ["Issued certificates",issued.length,"award","Issued"],
    ["Awaiting issuance",pending.length,"clock","Eligible"],
    ["Certified events",new Set(issued.map(r => r.event.id)).size,"calendar",""]
  ];

  return (
    <section className="sc-workspace">

      <div className="sc-hero">
        <div>
          <small>PLATFORM CERTIFICATE MANAGEMENT</small>
          <h2>Recognising every achievement.</h2>
          <p>Manage and verify participation certificates across institutions.</p>
        </div>
        <div className="sc-hero-icon">
          <UniGoSuperCertificateIcon name="award"/>
        </div>
      </div>

      <div className="sc-stats">
        {stats.map(([label,count,icon,value]) => (
          <button type="button" key={label}
            className={"sc-stat " + (status === value && value ? "selected" : "")}
            onClick={() => {
              S(value);
              if (!value) E("");
            }}>
            <span className="sc-stat-icon">
              <UniGoSuperCertificateIcon name={icon}/>
            </span>
            <strong>{count}</strong>
            <small>{label}</small>
          </button>
        ))}
      </div>

      <div className="sc-filters">
        <label>
          Event
          <select value={event} onChange={e => E(e.target.value)}>
            <option value="">All events</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>{e.title}</option>
            ))}
          </select>
        </label>

        <label>
          Search certificates
          <input value={q} onChange={e => Q(e.target.value)}
            placeholder="Student, event or certificate ID..."/>
        </label>

        <label>
          Certificate status
          <select value={status} onChange={e => S(e.target.value)}>
            <option value="">All statuses</option>
            <option value="Issued">Issued</option>
            <option value="Eligible">Eligible</option>
          </select>
        </label>

        <button type="button" className="sc-reset"
          onClick={() => {Q("");E("");S("");}}>
          Reset
        </button>
      </div>

      <div className="sc-heading">
        <div>
          <h3>Certificate directory</h3>
          <p>Participation records and digital credentials.</p>
        </div>
        <span>{list.length} certificates</span>
      </div>

      {list.length ? (
        <div className="sc-grid">
          {list.map(r => (
            <article className="sc-card" key={r.id}>

              <div className="sc-preview">
                <div className="sc-preview-inner">
                  <div className="sc-brand">
                    <UniGoSuperCertificateIcon name="award"/>
                    <b>UniGo</b>
                  </div>

                  <small>RECOGNITION OF ACHIEVEMENT</small>
                  <h3>Certificate of Participation</h3>
                  <p>Proudly presented to</p>
                  <h2>{r.name}</h2>
                  <div className="sc-gold-line"/>
                  <p>For participation in</p>
                  <strong>{r.event.title}</strong>

                  <div className="sc-seal">
                    <UniGoSuperCertificateIcon name="award"/>
                  </div>

                  <small>
                    {r.certificateId
                      ? "DIGITALLY VERIFIED BY UNIGO"
                      : "AWAITING CERTIFICATE ISSUANCE"}
                  </small>
                </div>
              </div>

              <div className="sc-card-body">

                <div className="sc-person">
                  <div>
                    <h3>{r.name}</h3>
                    <p>{r.college}</p>
                  </div>
                  <span className={"sc-status " +
                    (r.certificateId ? "issued" : "eligible")}>
                    {r.certificateId ? "Issued" : "Eligible"}
                  </span>
                </div>

                <div className="sc-event-info">
                  <UniGoSuperCertificateIcon name="calendar"/>
                  <span>{r.event.title}</span>
                </div>

                {r.certificateId && (
                  <div className="sc-id">
                    <div>
                      <small>Certificate ID</small>
                      <span title={r.certificateId}>
                        {r.certificateId.slice(0,18)}...
                      </span>
                    </div>
                    <button type="button"
                      title="Copy full certificate ID"
                      onClick={() => copyId(r.certificateId)}>
                      <UniGoSuperCertificateIcon name="copy"/>
                      {copied === r.certificateId ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}

                <div className="sc-actions">
                  <Certificate r={r}/>
                </div>

                {!r.certificateId && (
                  <p className="sc-pending-note">
                    Certificate is eligible for issuance by the authorized event organizer.
                  </p>
                )}

              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="sc-empty">
          <UniGoSuperCertificateIcon name="award"/>
          <h3>No certificates found</h3>
          <p>Try changing the event, search or status filters.</p>
          <button type="button"
            onClick={() => {Q("");E("");S("");}}>
            Clear filters
          </button>
        </div>
      )}

      <div className="sc-note">
        <UniGoSuperCertificateIcon name="shield"/>
        Certificate previews are illustrative. Download the official PDF
        for the complete digitally verifiable certificate.
      </div>

    </section>
  );
}

function UniGoSuperCertificateIcon({name}) {
  const paths = {
    award:"M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12M8 14l-2 8 6-3 6 3-2-8",
    calendar:"M3 6h18v15H3zM7 3v6M17 3v6M3 11h18",
    clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    copy:"M8 8h13v13H8zM16 8V3H3v13h5",
    shield:"M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4"
  };

  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.award}/>
    </svg>
  );
}

function UniGoSuperRegistrationDirectory() {
  const { rows, events } = useApp();

  const [q,Q] = useState("");
  const [event,E] = useState("");
  const [college,C] = useState("");
  const [payment,P] = useState("");
  const [attendance,A] = useState("");
  const [current,G] = useState(1);

  const perPage = 10;

  const colleges = [...new Set(
    rows.map(r => r.college).filter(Boolean)
  )].sort();

  const paymentNames = {
    NOT_REQUIRED: "Free event",
    VERIFIED: "Verified",
    PENDING: "Pending",
    REJECTED: "Rejected"
  };

  const stats = [
    ["Total registrations",rows.length,"","records"],
    ["Confirmed",rows.filter(r => confirmed(r)).length,"CONFIRMED","check"],
    ["Pending payments",rows.filter(r => r.paymentStatus === "PENDING").length,"PENDING","clock"],
    ["Rejected",rows.filter(r => r.paymentStatus === "REJECTED").length,"REJECTED","close"]
  ];

  const list = rows.filter(r =>
    matches(q,r.id,r.name,r.email,r.college,r.event.title,
      r.paymentReference,r.certificateId) &&
    (!event || String(r.event.id) === event) &&
    (!college || r.college === college) &&
    (!payment || (
      payment === "CONFIRMED"
        ? confirmed(r)
        : r.paymentStatus === payment
    )) &&
    (!attendance || (
      attendance === "present" ? r.checkedIn : !r.checkedIn
    ))
  );

  const pages = Math.max(1,Math.ceil(list.length / perPage));
  const activePage = Math.min(current,pages);

  const visible = list.slice(
    (activePage - 1) * perPage,
    activePage * perPage
  );

  function change(setter,value) {
    setter(value);
    G(1);
  }

  function reset() {
    Q("");
    E("");
    C("");
    P("");
    A("");
    G(1);
  }

  return (
    <section className="srg-workspace">

      <div className="srg-hero">
        <div>
          <small>PLATFORM REGISTRATION MANAGEMENT</small>
          <h2>Every registration, accounted for.</h2>
          <p>Monitor student participation and payment verification across colleges.</p>
        </div>
        <div className="srg-hero-icon">
          <UniGoRegistrationIcon name="records"/>
        </div>
      </div>

      <div className="srg-stats">
        {stats.map(([label,count,value,icon]) => (
          <button type="button" key={label}
            className={"srg-stat " +
              (payment === value ? "selected " : "") +
              icon}
            onClick={() => change(P,value)}
            aria-pressed={payment === value}>

            <div className="srg-stat-top">
              <span className="srg-stat-icon">
                <UniGoRegistrationIcon name={icon}/>
              </span>
              <UniGoRegistrationIcon name="arrow"/>
            </div>

            <strong>{count}</strong>
            <small>{label}</small>
          </button>
        ))}
      </div>

      <section className="srg-panel">

        <div className="srg-heading">
          <div>
            <h3>Registration directory</h3>
            <p>Track registrations, payments and participation.</p>
          </div>
          <span>{list.length} of {rows.length} registrations</span>
        </div>

        <div className="srg-search">
          <UniGoRegistrationIcon name="search"/>
          <input
            aria-label="Search registrations"
            value={q}
            onChange={e => change(Q,e.target.value)}
            placeholder="Search student, event, email or registration ID..."
          />
          {q && (
            <button type="button" onClick={() => change(Q,"")}>
              Clear
            </button>
          )}
        </div>

        <div className="srg-filters">

          <label>
            Event
            <select value={event}
              onChange={e => change(E,e.target.value)}>
              <option value="">All events</option>
              {events.map(e => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
          </label>

          <label>
            Student college
            <select value={college}
              onChange={e => change(C,e.target.value)}>
              <option value="">All colleges</option>
              {colleges.map(name => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>

          <label>
            Payment status
            <select value={payment}
              onChange={e => change(P,e.target.value)}>
              <option value="">All statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              {Object.entries(paymentNames).map(([value,label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label>
            Attendance
            <select value={attendance}
              onChange={e => change(A,e.target.value)}>
              <option value="">All attendance</option>
              <option value="present">Checked in</option>
              <option value="absent">Not checked in</option>
            </select>
          </label>

          <button type="button" className="srg-reset" onClick={reset}>
            Reset
          </button>

        </div>

        {visible.length ? (
          <div className="srg-table-wrap">

            <table className="srg-table">
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Student</th>
                  <th>Event</th>
                  <th>Payment</th>
                  <th>Attendance</th>
                  <th>Certificate</th>
                </tr>
              </thead>

              <tbody>
                {visible.map(r => (
                  <tr key={r.id}>

                    <td>
                      <div className="srg-stack">
                        <strong>#{r.id}</strong>
                        <small>{String(r.registeredAt || "").slice(0,10) || "-"}</small>
                      </div>
                    </td>

                    <td>
                      <div className="srg-person">
                        <span className="srg-avatar">
                          {(r.name || "Student").trim().split(/\s+/)
                            .slice(0,2).map(n => n[0])
                            .join("").toUpperCase()}
                        </span>

                        <div className="srg-stack">
                          <strong>{r.name}</strong>
                          <small>{r.email}</small>
                          <small>{r.college}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <Link className="srg-event-link"
                        to={"/event/" + r.event.id}>
                        {r.event.title}
                      </Link>
                    </td>

                    <td>
                      <div className="srg-stack">
                        <span className={"srg-payment " +
                          (r.paymentStatus || "").toLowerCase()}>
                          <span className="srg-dot"/>
                          {paymentNames[r.paymentStatus] || r.paymentStatus}
                        </span>

                        {r.paymentReference && (
                          <small className="srg-reference"
                            title={r.paymentReference}>
                            {r.paymentReference}
                          </small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="srg-stack">
                        <span className={"srg-attendance " +
                          (r.checkedIn ? "present" : "")}>
                          <UniGoRegistrationIcon
                            name={r.checkedIn ? "check" : "clock"}/>
                          {r.checkedIn ? "Checked in" : "Not checked in"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="srg-stack">
                        <span className={"srg-cert-status " +
                          (r.certificateId ? "issued" : "")}>
                          {r.certificateId
                            ? "Issued"
                            : r.checkedIn && r.event.closed && confirmed(r)
                              ? "Eligible"
                              : "Not issued"}
                        </span>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        ) : (
          <div className="srg-empty">
            <UniGoRegistrationIcon name="records"/>
            <h3>No registrations found</h3>
            <p>Try changing your search or filters.</p>
            <button type="button" onClick={reset}>Clear filters</button>
          </div>
        )}

        <div className="srg-pagination">
          <small>
            Showing {list.length ? (activePage - 1) * perPage + 1 : 0}
            {" - "}
            {Math.min(activePage * perPage,list.length)}
            {" of "}{list.length} registrations
          </small>

          <div className="srg-page-buttons">
            <button type="button"
              disabled={activePage === 1}
              onClick={() => G(activePage - 1)}>
              Previous
            </button>

            <span>{activePage} / {pages}</span>

            <button type="button"
              disabled={activePage === pages}
              onClick={() => G(activePage + 1)}>
              Next
            </button>
          </div>
        </div>

      </section>

      <details className="srg-original">
        <summary>Detailed registration records and existing actions</summary>
        <UniGoPreviousRegistrationRecords/>
      </details>

      <div className="srg-note">
        <UniGoRegistrationIcon name="shield"/>
        Payment verification, certificate issuance and attendance
        actions remain subject to existing event ownership permissions.
      </div>

    </section>
  );
}

function UniGoRegistrationIcon({name}) {
  const paths = {
    records:"M8 4H5v17h14V4h-3M8 2h8v5H8zM8 11h8M8 15h8M8 18h5",
    check:"M5 12l4 4L19 6",
    clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
    close:"M6 6l12 12M18 6L6 18",
    search:"M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
    arrow:"M7 17L17 7M7 7h10v10",
    shield:"M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4"
  };

  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[name] || paths.records}/>
    </svg>
  );
}

function UniGoSuperReportsWorkspace() {
  const workspace = UniGoReportsUseRef(null);

  UniGoReportsUseEffect(() => {
    const root = workspace.current;
    if (!root) return;

    const priorities = {
      "registrations": ["Registrations", "users", 1],
      "verified revenue": ["Verified revenue", "revenue", 2],
      "attendance": ["Attendance rate", "attendance", 3],
      "certificates": ["Certificates issued", "award", 4]
    };

    function decorate() {
      const labels = [
        "registered colleges",
        "approved admins",
        "pending applications",
        "students",
        "events",
        "upcoming",
        "registrations",
        "confirmed",
        "pending payments",
        "verified",
        "rejected",
        "checked in",
        "attendance",
        "verified revenue",
        "certificates"
      ];

      const containers = new Map();

      root.querySelectorAll("small,span,p").forEach(el => {
        const label = el.textContent.trim().toLowerCase();

        if (!labels.includes(label)) return;

        const card = el.parentElement;
        const parent = card?.parentElement;

        if (!card || !parent) return;
        if (!card.querySelector("strong,b,h2,h3,h4")) return;

        if (!containers.has(parent)) {
          containers.set(parent,[]);
        }

        containers.get(parent).push({card,label});
      });

      containers.forEach((items,parent) => {
        if (items.length < 10) return;

        parent.classList.add("usr-metrics");

        items.forEach(({card,label}) => {
          card.classList.add("usr-metric");

          const priority = priorities[label];

          if (priority) {
            card.classList.add("usr-primary-metric");
            card.dataset.metricIcon = priority[1];
            card.style.order = String(priority[2]);
          } else {
            card.classList.add("usr-secondary-metric");
            card.style.order = "10";
          }
        });
      });
    }

    decorate();

    const observer = new MutationObserver(decorate);

    observer.observe(root,{
      childList:true,
      subtree:true,
      characterData:true
    });

    return () => observer.disconnect();

  },[]);

  return (
    <section className="usr-workspace" ref={workspace}>

      <div className="usr-hero">
        <div>
          <small>PLATFORM INTELLIGENCE</small>
          <h2>Turn insights into impact.</h2>
          <p>
            Understand platform performance, student engagement
            and event outcomes.
          </p>
        </div>

        <div className="usr-hero-icon">
          <svg viewBox="0 0 24 24" width="42" height="42"
            fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3v18h18M7 15l5-5 4 3 5-8"/>
            <path d="M16 5h5v5"/>
          </svg>
        </div>
      </div>

      <div className="usr-section-heading">
        <div>
          <h3>Performance analytics</h3>
          <p>Filter your reports by event and registration period.</p>
        </div>

        <span className="usr-live">
          <i/> Platform data
        </span>
      </div>

      <div className="usr-existing-reports">
        <UniGoReportsPreviousRecords/>
      </div>

      <div className="usr-note">
        <svg viewBox="0 0 24 24" width="22" height="22"
          fill="none" stroke="currentColor"
          strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="9"/>
          <path d="M12 11v6M12 7v1"/>
        </svg>

        <span>
          Reports use existing platform records and selected filters.
          Revenue represents verified payments.
        </span>
      </div>

    </section>
  );
}
