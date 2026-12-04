import { Link, NavLink } from "react-router-dom";

export default function HeaderBar({ user, onLogout }) {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link to="/" className="brand-link">
          <div className="brand-badge" aria-hidden="true">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <span className="brand-name">NammaClean Bengaluru</span>
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link${isActive ? " active" : ""}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/report"
            className={({ isActive }) =>
              `nav-link${isActive ? " active" : ""}`
            }
          >
            Report a missed pickup
          </NavLink>

          {user ? (
            <>
              <NavLink
                to="/my-reports"
                className={({ isActive }) =>
                  `nav-link${isActive ? " active" : ""}`
                }
              >
                My reports
              </NavLink>
              <button
                type="button"
                className="nav-link nav-btn"
                onClick={onLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `nav-link${isActive ? " active" : ""}`
                }
              >
                Sign in
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  `nav-link nav-register${isActive ? " active" : ""}`
                }
              >
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
