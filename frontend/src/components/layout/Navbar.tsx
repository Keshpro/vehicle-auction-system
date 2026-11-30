import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";

import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Menu,
  X,
  CarFront,
  UserRound,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Gavel,
  LogOut,
  LayoutDashboard,
  PlusCircle,
  Users,
  Warehouse,
  BarChart3,
} from "lucide-react";

// ==========================================
// MAIN NAVIGATION LINKS
// ==========================================

const navLinks = [
  {
    path: "/",
    label: "Home",
    end: true,
  },
  {
    path: "/auctions",
    label: "Live Auctions",
  },
  {
    path: "/vehicles",
    label: "Browse Vehicles",
    end: true,
  },
  {
    path: "/about",
    label: "About Us",
  },
];

// ==========================================
// PAIR 02 — VEHICLE MANAGEMENT LINKS
// ==========================================

const vehicleManagementLinks = [
  {
    path: "/vehicles/manage",
    label: "Vehicle Inventory",
    description: "View and manage registered vehicles",
    icon: LayoutDashboard,
  },
  {
    path: "/vehicles/add",
    label: "Add New Vehicle",
    description: "Register a new vehicle",
    icon: PlusCircle,
  },
  {
    path: "/vehicles/consignors",
    label: "Consignor Management",
    description: "Manage vehicle owners",
    icon: Users,
  },
  {
    path: "/vehicles/yards",
    label: "Yard Location Management",
    description: "Manage storage and vehicle transfers",
    icon: Warehouse,
  },
  {
    path: "/vehicles/reports",
    label: "Reports & Statistics",
    description: "View database reports and analytics",
    icon: BarChart3,
  },
];

// ==========================================
// NAVBAR
// ==========================================

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const [vehicleMenuOpen, setVehicleMenuOpen] =
    useState(false);

  const [mobileVehicleMenuOpen, setMobileVehicleMenuOpen] =
    useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const { user, loading, signOut } = useAuth();

  // Temporary management access for local development.
  // Set VITE_VEHICLE_MANAGEMENT_DEMO=false
  // when the admin integration is complete.

  const demoMode =
    import.meta.env.DEV &&
    import.meta.env.VITE_VEHICLE_MANAGEMENT_DEMO === "true";

  const canManageVehicles =
    demoMode ||
    user?.role?.toLowerCase() === "admin";

  const managementActive =
    vehicleManagementLinks.some(
      (link) => location.pathname === link.path
    ) ||
    location.pathname.startsWith("/vehicles/edit/");

  // ==========================================
  // CLOSE MENUS
  // ==========================================

  function closeMenu() {
    setOpen(false);
    setVehicleMenuOpen(false);
    setMobileVehicleMenuOpen(false);
  }

  useEffect(() => {
    setOpen(false);
    setVehicleMenuOpen(false);
    setMobileVehicleMenuOpen(false);
  }, [location.pathname]);

  // Close desktop dropdown when clicking outside.

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setVehicleMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setVehicleMenuOpen(false);
        setMobileVehicleMenuOpen(false);
        setOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  // ==========================================
  // LOGOUT
  // ==========================================

  async function handleLogout() {
    try {
      await signOut();

      closeMenu();

      navigate("/", {
        replace: true,
      });

    } catch (error) {
      console.error("Logout failed:", error);

      alert(
        "Could not log out. Please try again."
      );
    }
  }

  // ==========================================
  // HOW IT WORKS
  // ==========================================

  function handleHowItWorks() {
    closeMenu();

    if (location.pathname === "/") {
      document
        .getElementById("how-it-works")
        ?.scrollIntoView({
          behavior: "smooth",
        });
    }
  }

  // ==========================================
  // NAVBAR UI
  // ==========================================

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md">

      {/* COMPANY TOP BAR */}

      <div className="border-b border-slate-800 bg-[#101827]">

        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-5 py-2 md:px-8">

          <div className="flex min-w-0 items-center gap-2">

            <Gavel
              size={13}
              className="shrink-0 text-red-500"
            />

            <span className="truncate text-[10px] font-semibold tracking-wide text-slate-300 sm:text-xs">

              Schokman &amp; Samerawickreme

            </span>

          </div>

          <div className="hidden items-center gap-2 sm:flex">

            <span className="h-1.5 w-1.5 rounded-full bg-green-400" />

            <span className="text-[11px] font-medium text-slate-300">

              Vehicle Auction &amp; Bidding Platform

            </span>

          </div>

        </div>

      </div>

      {/* MAIN NAVBAR */}

      <nav className="mx-auto flex h-[78px] max-w-[1600px] items-center justify-between gap-5 px-5 md:px-8">

        {/* LOGO / BRAND */}

        <Link
          to="/"
          onClick={closeMenu}
          className="flex min-w-0 shrink-0 items-center gap-3"
        >

          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm">

            <CarFront
              size={27}
              strokeWidth={2.2}
            />

            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#101827]">

              <Gavel size={10} />

            </span>

          </div>

          <div className="flex flex-col leading-tight">

            <span className="text-[17px] font-black italic tracking-tight text-slate-900 sm:text-lg">

              VEHICLE

              <span className="text-red-600">

                AUCTION

              </span>

            </span>

            <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.17em] text-slate-500">

              S&amp;S Auction Platform

            </span>

          </div>

        </Link>

        {/* ================================== */}
        {/* DESKTOP NAVIGATION */}
        {/* ================================== */}

        <div className="hidden items-center gap-1 xl:flex">

          {navLinks.map((link) => (

            <NavLink
              key={link.path}
              to={link.path}
              end={link.end}
              onClick={closeMenu}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-red-50 text-red-600"
                    : "text-slate-700 hover:bg-slate-50 hover:text-red-600"
                }`
              }
            >

              {link.label}

            </NavLink>

          ))}

          {/* ================================== */}
          {/* VEHICLE MANAGEMENT DROPDOWN */}
          {/* ================================== */}

          {canManageVehicles && (

            <div
              ref={dropdownRef}
              className="relative"
            >

              <button
                type="button"
                aria-expanded={vehicleMenuOpen}
                aria-controls="vehicle-management-menu"
                onClick={() =>
                  setVehicleMenuOpen(
                    (previous) => !previous
                  )
                }
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-3 text-sm font-bold transition ${
                  managementActive || vehicleMenuOpen
                    ? "bg-red-50 text-red-600"
                    : "text-slate-700 hover:bg-red-50 hover:text-red-600"
                }`}
              >

                <CarFront size={18} />

                Vehicle Management

                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${
                    vehicleMenuOpen
                      ? "rotate-180"
                      : ""
                  }`}
                />

              </button>

              {/* DROPDOWN CONTENT */}

              {vehicleMenuOpen && (

                <div
                  id="vehicle-management-menu"
                  className="absolute right-0 top-full mt-3 w-[340px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
                >

                  {/* DROPDOWN HEADER */}

                  <div className="bg-[#101827] px-5 py-5 text-white">

                    <div className="flex items-center gap-3">

                      <div className="rounded-lg bg-red-600 p-3">

                        <CarFront size={23} />

                      </div>

                      <div>

                        <p className="text-sm font-black">

                          Vehicle Management

                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">

                          Vehicle &amp; Consignor Operations

                        </p>

                      </div>

                    </div>

                  </div>

                  {/* MANAGEMENT LINKS */}

                  <div className="space-y-1 p-2">

                    {vehicleManagementLinks.map(
                      ({ path, label, description, icon: Icon }) => (

                        <NavLink
                          key={path}
                          to={path}
                          end
                          onClick={closeMenu}
                          className={({ isActive }) =>
                            `group flex items-center gap-3 rounded-lg p-3 transition ${
                              isActive
                                ? "bg-red-50"
                                : "hover:bg-slate-50"
                            }`
                          }
                        >

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 transition group-hover:bg-red-600 group-hover:text-white">

                            <Icon size={19} />

                          </div>

                          <div className="min-w-0 flex-1">

                            <p className="text-sm font-bold text-slate-800 group-hover:text-red-600">

                              {label}

                            </p>

                            <p className="mt-1 text-[11px] leading-4 text-slate-500">

                              {description}

                            </p>

                          </div>

                          <ChevronRight
                            size={15}
                            className="shrink-0 text-slate-400 group-hover:text-red-600"
                          />

                        </NavLink>

                      )
                    )}

                  </div>

                  {/* DROPDOWN FOOTER */}

                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">

                    <Link
                      to="/vehicles/manage"
                      onClick={closeMenu}
                      className="flex items-center justify-center gap-2 text-xs font-bold text-red-600 hover:text-red-700"
                    >

                      Open Management Dashboard

                      <ArrowRight size={15} />

                    </Link>

                  </div>

                </div>

              )}

            </div>

          )}

        </div>

        {/* ================================== */}
        {/* DESKTOP AUTHENTICATION ACTIONS */}
        {/* ================================== */}

        <div className="hidden shrink-0 items-center gap-3 xl:flex">

          {!loading && (

            user ? (

              <>

                <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5">

                  <UserRound
                    size={17}
                    className="text-red-600"
                  />

                  <div className="max-w-[130px]">

                    <p className="truncate text-sm font-bold text-slate-800">

                      {user.fullName}

                    </p>

                    <p className="text-[10px] font-medium text-slate-500">

                      {user.role}

                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >

                  <LogOut size={16} />

                  Logout

                </button>

              </>

            ) : (

              <>

                <Link
                  to="/login"
                  className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >

                  <UserRound size={17} />

                  Login

                </Link>

                <Link
                  to="/register"
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 hover:shadow-md"
                >

                  Register

                  <ArrowRight size={16} />

                </Link>

              </>

            )

          )}

        </div>

        {/* MOBILE MENU BUTTON */}

        <button
          type="button"
          aria-label={
            open ? "Close menu" : "Open menu"
          }
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() =>
            setOpen((previous) => !previous)
          }
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-800 transition hover:bg-slate-100 xl:hidden"
        >

          {open ? (

            <X size={23} />

          ) : (

            <Menu size={23} />

          )}

        </button>

      </nav>

      {/* ================================== */}
      {/* MOBILE NAVIGATION */}
      {/* ================================== */}

      {open && (

        <div
          id="mobile-navigation"
          className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-5 pb-6 pt-4 shadow-lg xl:hidden"
        >

          <div className="mx-auto flex max-w-7xl flex-col gap-1">

            {/* MOBILE BRAND HEADING */}

            <div className="mb-3 rounded-xl bg-slate-50 p-4">

              <p className="text-xs font-bold text-slate-900">

                Schokman &amp; Samerawickreme

              </p>

              <p className="mt-1 text-[11px] text-slate-500">

                Vehicle Auction &amp; Bidding Platform

              </p>

            </div>

            {/* MOBILE MAIN LINKS */}

            {navLinks.map((link) => (

              <NavLink
                key={link.path}
                to={link.path}
                end={link.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-red-50 text-red-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`
                }
              >

                {link.label}

                <ChevronRight size={16} />

              </NavLink>

            ))}

            {/* ================================== */}
            {/* MOBILE VEHICLE MANAGEMENT */}
            {/* ================================== */}

            {canManageVehicles && (

              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">

                <button
                  type="button"
                  aria-expanded={mobileVehicleMenuOpen}
                  aria-controls="mobile-vehicle-management"
                  onClick={() =>
                    setMobileVehicleMenuOpen(
                      (previous) => !previous
                    )
                  }
                  className="flex w-full items-center justify-between bg-red-50 px-4 py-4 text-sm font-bold text-red-600"
                >

                  <span className="flex items-center gap-3">

                    <CarFront size={20} />

                    Vehicle Management

                  </span>

                  <ChevronDown
                    size={18}
                    className={`transition-transform ${
                      mobileVehicleMenuOpen
                        ? "rotate-180"
                        : ""
                    }`}
                  />

                </button>

                {mobileVehicleMenuOpen && (

                  <div
                    id="mobile-vehicle-management"
                    className="space-y-1 p-2"
                  >

                    {vehicleManagementLinks.map(
                      ({ path, label, icon: Icon }) => (

                        <NavLink
                          key={path}
                          to={path}
                          end
                          onClick={closeMenu}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition ${
                              isActive
                                ? "bg-red-50 text-red-600"
                                : "text-slate-700 hover:bg-slate-50"
                            }`
                          }
                        >

                          <Icon
                            size={18}
                            className="text-red-600"
                          />

                          <span className="flex-1">

                            {label}

                          </span>

                          <ChevronRight size={15} />

                        </NavLink>

                      )
                    )}

                  </div>

                )}

              </div>

            )}

            {/* HOW IT WORKS */}

            <Link
              to="/#how-it-works"
              onClick={handleHowItWorks}
              className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >

              How It Works

              <ChevronRight size={16} />

            </Link>

            <div className="my-3 border-t border-slate-200" />

            {/* MOBILE AUTHENTICATION */}

            {!loading && (

              user ? (

                <>

                  <div className="rounded-xl bg-slate-50 p-4">

                    <div className="flex items-center gap-2">

                      <UserRound
                        size={19}
                        className="text-red-600"
                      />

                      <div>

                        <p className="text-sm font-bold text-slate-900">

                          {user.fullName}

                        </p>

                        <p className="text-xs text-slate-500">

                          {user.role}

                        </p>

                      </div>

                    </div>

                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-red-50 hover:text-red-600"
                  >

                    <LogOut size={17} />

                    Logout

                  </button>

                </>

              ) : (

                <>

                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                  >

                    <UserRound size={17} />

                    Login

                  </Link>

                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700"
                  >

                    Register Now

                    <ArrowRight size={17} />

                  </Link>

                </>

              )

            )}

          </div>

        </div>

      )}

    </header>
  );
}