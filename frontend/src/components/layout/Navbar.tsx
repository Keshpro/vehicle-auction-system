import {
  useEffect,
  useRef,
  useState,
} from "react";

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
  Bell,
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
  Grid3X3,
  Pencil,
  Eye,
  Images,
  Trash2,
  ArrowRightLeft,
  Search,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { getUnreadCount } from "../../features/notifications/services/notificationService";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// TYPES
// ==========================================

type VehicleAction =
  | "edit"
  | "details"
  | "photos"
  | "delete"
  | "transfer";

interface Vehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  registrationNumber: string | null;
  yardLocationId: number;
}

interface YardLocation {
  yardLocationId: number;
  locationName: string;
  address: string | null;
}

const vehicleLinks = [
  {
    path: "/vehicles",
    label: "Browse All Brands",
    description: "Explore all vehicle brands",
    icon: Grid3X3,
    management: false,
  },
  {
    path: "/vehicles/manage",
    label: "Vehicle Inventory",
    description: "View all registered vehicles",
    icon: LayoutDashboard,
    management: true,
  },
  {
    path: "/vehicles/add",
    label: "Add New Vehicle",
    description: "Register a new vehicle",
    icon: PlusCircle,
    management: true,
  },
  {
    action: "edit" as VehicleAction,
    label: "Edit Vehicle",
    description: "Select a vehicle to update",
    icon: Pencil,
    management: true,
  },
  {
    action: "details" as VehicleAction,
    label: "Vehicle Details",
    description: "View vehicle specifications",
    icon: Eye,
    management: true,
  },
  {
    action: "photos" as VehicleAction,
    label: "Vehicle Photo Management",
    description: "Manage vehicle images",
    icon: Images,
    management: true,
  },
  {
    action: "delete" as VehicleAction,
    label: "Delete Vehicle",
    description: "Remove a registered vehicle",
    icon: Trash2,
    management: true,
  },
  {
    path: "/vehicles/consignors",
    label: "Consignor Management",
    description: "Manage vehicle owners",
    icon: Users,
    management: true,
  },
  {
    path: "/vehicles/yards",
    label: "Yard Location Management",
    description: "Manage storage locations",
    icon: Warehouse,
    management: true,
  },
  {
    action: "transfer" as VehicleAction,
    label: "Vehicle Transfer",
    description: "Transfer vehicles between yards",
    icon: ArrowRightLeft,
    management: true,
  },
  {
    path: "/vehicles/reports",
    label: "Reports & Statistics",
    description: "View database analytics",
    icon: BarChart3,
    management: true,
  },
];

const actionTitles: Record<VehicleAction, string> = {
  edit: "Edit Vehicle",
  details: "View Vehicle Details",
  photos: "Vehicle Photo Management",
  delete: "Delete Vehicle",
  transfer: "Transfer Vehicle",
};

const desktopLinkClass = ({
  isActive,
}: {
  isActive: boolean;
}) =>
  `whitespace-nowrap rounded-lg px-3 py-3 text-sm font-semibold transition ${
    isActive
      ? "bg-red-50 text-red-600"
      : "text-slate-700 hover:bg-slate-50 hover:text-red-600"
  }`;

const mobileLinkClass = ({
  isActive,
}: {
  isActive: boolean;
}) =>
  `flex items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold transition ${
    isActive
      ? "bg-red-50 text-red-600"
      : "text-slate-700 hover:bg-slate-50"
  }`;

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
      credentials: "include",
    }
  );

  if (!response.ok) {
    const result = await response
      .json()
      .catch(() => null);

    throw new Error(
      result?.message ||
        result?.title ||
        `Request failed (${response.status}).`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();

  return (
    text ? JSON.parse(text) : undefined
  ) as T;
}

// ==========================================
// NAVBAR COMPONENT
// ==========================================

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const [vehicleMenuOpen, setVehicleMenuOpen] =
    useState(false);

  const [
    mobileVehicleMenuOpen,
    setMobileVehicleMenuOpen,
  ] = useState(false);

  const dropdownRef =
    useRef<HTMLDivElement>(null);

  const location = useLocation();

  const navigate = useNavigate();

  const { user, loading, signOut } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  // ==========================================
  // MANAGEMENT ACCESS
  // ==========================================

  const demoMode =
    import.meta.env.DEV &&
    import.meta.env.VITE_VEHICLE_MANAGEMENT_DEMO ===
      "true";

  const canManageVehicles =
    demoMode ||
    user?.role?.toLowerCase() === "admin";

  const visibleVehicleLinks =
    vehicleLinks.filter(
      (link) =>
        !link.management || canManageVehicles
    );

  const vehicleSectionActive =
    location.pathname === "/vehicles" ||
    location.pathname.startsWith("/vehicles/");

  // ==========================================
  // VEHICLE SELECTION MODAL
  // ==========================================

  const [activeAction, setActiveAction] =
    useState<VehicleAction | null>(null);

  const [vehicles, setVehicles] =
    useState<Vehicle[]>([]);

  const [yards, setYards] =
    useState<YardLocation[]>([]);

  const [vehiclesLoading, setVehiclesLoading] =
    useState(false);

  const [vehicleSearch, setVehicleSearch] =
    useState("");

  const [selectedVehicle, setSelectedVehicle] =
    useState<Vehicle | null>(null);

  const [destinationYard, setDestinationYard] =
    useState("");

  const [processing, setProcessing] =
    useState(false);

  const [actionError, setActionError] =
    useState("");

  const [actionSuccess, setActionSuccess] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ==========================================
  // CLOSE MENUS
  // ==========================================

  function closeMenu() {
    setOpen(false);
    setVehicleMenuOpen(false);
    setMobileVehicleMenuOpen(false);
  }

  function closeActionModal() {
    if (processing) return;

    setActiveAction(null);
    setSelectedVehicle(null);
    setVehicleSearch("");
    setDestinationYard("");
    setActionError("");
  }

  useEffect(() => {
    setOpen(false);
    setVehicleMenuOpen(false);
    setMobileVehicleMenuOpen(false);
    setActiveAction(null);
    setSelectedVehicle(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleOutsideClick(
      event: MouseEvent
    ) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setVehicleMenuOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  useEffect(() => {
    function handleEscape(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setOpen(false);
        setVehicleMenuOpen(false);
        setMobileVehicleMenuOpen(false);

        if (!processing) {
          setActiveAction(null);
          setSelectedVehicle(null);
        }
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [processing]);

  useEffect(() => {
  if (!user) {
    setUnreadCount(0);
    return;
  }

  const loadUnreadCount = async () => {
    try {
      const count = await getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error("Failed to load unread notifications:", error);
    }
  };

  loadUnreadCount();
}, [user]);

  // ==========================================
  // LOAD REAL VEHICLES AND YARDS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    if (!activeAction || !canManageVehicles) {
      return () => controller.abort();
    }

    async function loadRecords() {
      setVehiclesLoading(true);
      setActionError("");
      setVehicles([]);
      setYards([]);

      try {
        const vehicleData =
          await apiRequest<Vehicle[]>(
            "/api/vehicles",
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(vehicleData)) {
          throw new Error(
            "Invalid vehicle API response."
          );
        }

        if (controller.signal.aborted) return;

        setVehicles(vehicleData);

        if (activeAction === "transfer") {
          const yardData =
            await apiRequest<YardLocation[]>(
              "/api/yard-locations",
              {
                signal: controller.signal,
              }
            );

          if (!Array.isArray(yardData)) {
            throw new Error(
              "Invalid yard API response."
            );
          }

          if (!controller.signal.aborted) {
            setYards(yardData);
          }
        }

      } catch (error: unknown) {
        if (controller.signal.aborted) return;

        setActionError(
          error instanceof Error
            ? error.message
            : "Unable to load records."
        );

      } finally {
        if (!controller.signal.aborted) {
          setVehiclesLoading(false);
        }
      }
    }

    void loadRecords();

    return () => controller.abort();

  }, [
    activeAction,
    canManageVehicles,
    refreshKey,
  ]);

  // ==========================================
  // OPEN VEHICLE ACTION
  // ==========================================

  function openVehicleAction(
    action: VehicleAction
  ) {
    if (!canManageVehicles || processing) {
      return;
    }

    closeMenu();

    setVehicleSearch("");
    setSelectedVehicle(null);
    setDestinationYard("");
    setActionError("");
    setActionSuccess("");
    setActiveAction(action);
    setRefreshKey((previous) => previous + 1);
  }

  // ==========================================
  // HANDLE VEHICLE SELECTION
  // ==========================================

  function handleVehicleSelection(
    vehicle: Vehicle
  ) {
    if (processing || !canManageVehicles) {
      return;
    }

    setActionError("");

    switch (activeAction) {
      case "edit":
        closeActionModal();

        navigate(
          `/vehicles/edit/${vehicle.vehicleId}`
        );

        break;

      case "details":
        closeActionModal();

        navigate(
          `/vehicles/${vehicle.vehicleId}`
        );

        break;

      case "photos":
        closeActionModal();

        navigate(
          `/vehicles/${vehicle.vehicleId}#vehicle-photos`
        );

        break;

      case "delete":
      case "transfer":
        setSelectedVehicle(vehicle);
        setDestinationYard("");
        break;
    }
  }

  // ==========================================
  // DELETE VEHICLE
  // ==========================================

  async function deleteVehicle() {
    if (
      !selectedVehicle ||
      processing ||
      !canManageVehicles
    ) {
      return;
    }

    setProcessing(true);
    setActionError("");

    try {
      await apiRequest(
        `/api/vehicles/${selectedVehicle.vehicleId}`,
        {
          method: "DELETE",
        }
      );

      setActionSuccess(
        `${selectedVehicle.make} ${selectedVehicle.model} deleted successfully.`
      );

      setActiveAction(null);
      setSelectedVehicle(null);

      navigate("/vehicles/manage", {
        state: {
          refresh: Date.now(),
        },
      });

    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to delete vehicle."
      );

    } finally {
      setProcessing(false);
    }
  }

  // ==========================================
  // TRANSFER VEHICLE
  // ==========================================

  async function transferVehicle() {
    if (
      !selectedVehicle ||
      processing ||
      !canManageVehicles
    ) {
      return;
    }

    const newYardLocationId =
      Number(destinationYard);

    if (
      !yards.some(
        (yard) =>
          yard.yardLocationId ===
          newYardLocationId
      )
    ) {
      setActionError(
        "Please select a valid destination yard."
      );

      return;
    }

    if (
      newYardLocationId ===
      selectedVehicle.yardLocationId
    ) {
      setActionError(
        "Select a different yard location."
      );

      return;
    }

    setProcessing(true);
    setActionError("");

    try {
      await apiRequest(
        "/api/yard-locations/transfer",
        {
          method: "PUT",

          body: JSON.stringify({
            vehicleId: selectedVehicle.vehicleId,
            newYardLocationId,
          }),
        }
      );

      setActionSuccess(
        "Vehicle transferred successfully."
      );

      setActiveAction(null);
      setSelectedVehicle(null);
      setDestinationYard("");

      navigate("/vehicles/yards", {
        state: {
          refresh: Date.now(),
        },
      });

    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to transfer vehicle."
      );

    } finally {
      setProcessing(false);
    }
  }

  // ==========================================
  // SEARCH VEHICLES
  // ==========================================

  const filteredVehicles =
    vehicles.filter((vehicle) =>
      [
        vehicle.vehicleId,
        vehicle.make,
        vehicle.model,
        vehicle.manufactureYear,
        vehicle.registrationNumber,
      ]
        .join(" ")
        .toLowerCase()
        .includes(
          vehicleSearch.trim().toLowerCase()
        )
    );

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
      console.error(
        "Logout failed:",
        error
      );

      alert(
        "Could not log out. Please try again."
      );
    }
  }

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
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md">

        {/* COMPANY TOP BAR */}

        <div className="border-b border-slate-800 bg-[#101827]">

          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-2 md:px-8">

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

        <nav className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-5 px-5 md:px-8">

          {/* LOGO */}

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

          {/* DESKTOP NAVIGATION */}

          <div className="hidden items-center gap-1 xl:flex">

            <NavLink
              to="/"
              end
              onClick={closeMenu}
              className={desktopLinkClass}
            >
              Home
            </NavLink>

            <NavLink
              to="/auctions"
              onClick={closeMenu}
              className={desktopLinkClass}
            >
              Live Auctions
            </NavLink>

            {/* BROWSE VEHICLES DROPDOWN */}

            <div
              ref={dropdownRef}
              className="relative"
            >

              <button
                type="button"
                aria-expanded={vehicleMenuOpen}
                aria-controls="browse-vehicles-dropdown"
                onClick={() =>
                  setVehicleMenuOpen(
                    (previous) => !previous
                  )
                }
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-3 text-sm font-semibold transition ${
                  vehicleMenuOpen ||
                  vehicleSectionActive
                    ? "bg-red-50 text-red-600"
                    : "text-slate-700 hover:bg-slate-50 hover:text-red-600"
                }`}
              >

                Browse Vehicles

                <ChevronDown
                  size={16}
                  className={`transition-transform ${
                    vehicleMenuOpen
                      ? "rotate-180"
                      : ""
                  }`}
                />

              </button>

              {vehicleMenuOpen && (

                <div
                  id="browse-vehicles-dropdown"
                  className="absolute left-1/2 top-full mt-3 flex max-h-[calc(100dvh-135px)] w-[350px] -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
                >

                  {/* DROPDOWN HEADER */}

                  <div className="shrink-0 bg-[#101827] px-5 py-4 text-white">

                    <div className="flex items-center gap-3">

                      <div className="rounded-lg bg-red-600 p-2.5">

                        <CarFront size={23} />

                      </div>

                      <div>

                        <p className="text-sm font-black">
                          Browse Vehicles
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          Vehicle &amp; Consignor Management
                        </p>

                      </div>

                    </div>

                  </div>

                  {/* SCROLLABLE DROPDOWN LINKS */}

                  <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">

                    {visibleVehicleLinks.map(
                      (link, index) => {
                        const Icon = link.icon;

                        const content = (
                          <>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 transition group-hover:bg-red-600 group-hover:text-white">

                              <Icon size={19} />

                            </div>

                            <div className="min-w-0 flex-1">

                              <p className="text-sm font-bold text-slate-800 group-hover:text-red-600">
                                {link.label}
                              </p>

                              <p className="mt-1 text-[11px] leading-4 text-slate-500">
                                {link.description}
                              </p>

                            </div>

                            <ChevronRight
                              size={15}
                              className="shrink-0 text-slate-400"
                            />
                          </>
                        );

                        return (
                          <div key={link.label}>

                            {index === 1 && (

                              <div className="mx-3 mb-2 mt-2 border-t border-slate-200 pt-3">

                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                  Vehicle Management
                                </p>

                              </div>

                            )}

                            {link.action ? (

                              <button
                                type="button"
                                onClick={() =>
                                  openVehicleAction(
                                    link.action!
                                  )
                                }
                                className="group flex w-full items-center gap-3 rounded-lg p-3 text-left transition hover:bg-red-50"
                              >
                                {content}
                              </button>

                            ) : (

                              <NavLink
                                to={link.path!}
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
                                {content}
                              </NavLink>

                            )}

                          </div>
                        );
                      }
                    )}

                  </div>

                  {/* DROPDOWN FOOTER */}

                  {canManageVehicles && (

                    <div className="shrink-0 border-t border-slate-100 bg-slate-50 px-5 py-3">

                      <Link
                        to="/vehicles/manage"
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 text-xs font-bold text-red-600 hover:text-red-700"
                      >

                        Open Vehicle Dashboard

                        <ArrowRight size={15} />

                      </Link>

                    </div>

                  )}

                </div>

              )}

            </div>

            <NavLink
              to="/about"
              onClick={closeMenu}
              className={desktopLinkClass}
            >
              About Us
            </NavLink>

          </div>

          {/* DESKTOP AUTHENTICATION */}

          <div className="hidden shrink-0 items-center gap-3 xl:flex">

            {!loading && (
              user ? ( <>{/* NOTIFICATION BELL  */}
      <Link
        to="/notifications"
        onClick={closeMenu}
        className="relative flex items-center justify-center rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-red-600"
        title="Notifications"
      >
        <Bell size={22} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Link>

      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5"></div>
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
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-red-50 hover:text-red-600"
                  >

                    <LogOut size={16} />

                    Logout

                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >

                    <UserRound size={17} />

                    Login

                  </Link>

                  <Link
                    to="/register"
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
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
              open
                ? "Close menu"
                : "Open menu"
            }
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() =>
              setOpen((previous) => !previous)
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-100 xl:hidden"
          >

            {open ? (
              <X size={23} />
            ) : (
              <Menu size={23} />
            )}

          </button>

        </nav>

        {/* MOBILE NAVIGATION */}

        {open && (

          <div
            id="mobile-navigation"
            className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-5 pb-6 pt-4 shadow-lg xl:hidden"
          >

            <div className="mx-auto flex max-w-7xl flex-col gap-1">

              <div className="mb-3 rounded-xl bg-slate-50 p-4">

                <p className="text-xs font-bold text-slate-900">
                  Schokman &amp; Samerawickreme
                </p>

                <p className="mt-1 text-[11px] text-slate-500">
                  Vehicle Auction &amp; Bidding Platform
                </p>

              </div>

              <NavLink
                to="/"
                end
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                Home
                <ChevronRight size={16} />
              </NavLink>

              <NavLink
                to="/auctions"
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                Live Auctions
                <ChevronRight size={16} />
              </NavLink>

              {/* MOBILE VEHICLE DROPDOWN */}

              <div className="overflow-hidden rounded-lg">

                <button
                  type="button"
                  aria-expanded={mobileVehicleMenuOpen}
                  aria-controls="mobile-browse-vehicles"
                  onClick={() =>
                    setMobileVehicleMenuOpen(
                      (previous) => !previous
                    )
                  }
                  className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold ${
                    vehicleSectionActive ||
                    mobileVehicleMenuOpen
                      ? "bg-red-50 text-red-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >

                  <span className="flex items-center gap-2">

                    <CarFront size={18} />

                    Browse Vehicles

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
                    id="mobile-browse-vehicles"
                    className="ml-4 mt-2 space-y-1 border-l-2 border-red-100 pl-2"
                  >

                    {visibleVehicleLinks.map(
                      (link) => {
                        const Icon = link.icon;

                        const content = (
                          <>
                            <Icon
                              size={18}
                              className="shrink-0 text-red-600"
                            />

                            <span className="flex-1">
                              {link.label}
                            </span>

                            <ChevronRight size={15} />
                          </>
                        );

                        return link.action ? (

                          <button
                            key={link.label}
                            type="button"
                            onClick={() =>
                              openVehicleAction(
                                link.action!
                              )
                            }
                            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-semibold text-slate-700 hover:bg-red-50"
                          >
                            {content}
                          </button>

                        ) : (

                          <NavLink
                            key={link.label}
                            to={link.path!}
                            end
                            onClick={closeMenu}
                            className={({ isActive }) =>
                              `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold ${
                                isActive
                                  ? "bg-red-50 text-red-600"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`
                            }
                          >
                            {content}
                          </NavLink>

                        );
                      }
                    )}

                  </div>

                )}

              </div>

              <NavLink
                to="/about"
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                About Us
                <ChevronRight size={16} />
              </NavLink>

              <Link
                to="/#how-it-works"
                onClick={handleHowItWorks}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                How It Works
                <ChevronRight size={16} />
              </Link>

              <div className="my-3 border-t border-slate-200" />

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
                      className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-red-50"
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
                      className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800"
                    >

                      <UserRound size={17} />

                      Login

                    </Link>

                    <Link
                      to="/register"
                      onClick={closeMenu}
                      className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white"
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

      {/* ====================================== */}
      {/* SUCCESS NOTIFICATION */}
      {/* ====================================== */}

      {actionSuccess && (

        <div
          role="status"
          className="fixed right-5 top-32 z-[100] flex max-w-[90vw] items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700 shadow-xl"
        >

          <CheckCircle2
            size={22}
            className="shrink-0"
          />

          {actionSuccess}

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setActionSuccess("")}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* ====================================== */}
      {/* VEHICLE SELECTION MODAL */}
      {/* ====================================== */}

      {activeAction && canManageVehicles && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vehicle-action-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >

          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex shrink-0 items-center justify-between gap-4 bg-[#101827] p-5 text-white">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-red-600 p-3">
                  <CarFront size={25} />
                </div>

                <div>

                  <h2
                    id="vehicle-action-title"
                    className="text-lg font-black"
                  >
                    {actionTitles[activeAction]}
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Select a registered vehicle
                  </p>

                </div>

              </div>

              <button
                type="button"
                disabled={processing}
                onClick={closeActionModal}
                aria-label="Close modal"
                className="rounded-lg bg-white/10 p-2 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={21} />
              </button>

            </div>

            {/* MODAL CONTENT */}

            <div className="min-h-0 flex-1 overflow-y-auto p-5">

              {actionError && (

                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                  <AlertCircle
                    size={19}
                    className="shrink-0"
                  />

                  {actionError}

                </div>

              )}

              {/* SELECT A VEHICLE */}

              {!selectedVehicle ? (

                <>

                  <div className="relative mb-5">

                    <Search
                      size={18}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={vehicleSearch}
                      onChange={(event) =>
                        setVehicleSearch(
                          event.target.value
                        )
                      }
                      placeholder="Search brand, model or registration..."
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 pl-11 text-sm outline-none focus:border-red-600"
                    />

                  </div>

                  {vehiclesLoading ? (

                    <div className="flex flex-col items-center justify-center gap-4 py-16">

                      <LoaderCircle
                        size={35}
                        className="animate-spin text-red-600"
                      />

                      <p className="text-sm text-slate-500">
                        Loading vehicles from database...
                      </p>

                    </div>

                  ) : actionError ? (

                    <div className="py-8 text-center">

                      <button
                        type="button"
                        onClick={() =>
                          setRefreshKey(
                            (previous) => previous + 1
                          )
                        }
                        className="rounded-lg bg-red-600 px-6 py-3 text-sm font-bold text-white"
                      >
                        Retry
                      </button>

                    </div>

                  ) : filteredVehicles.length === 0 ? (

                    <div className="py-12 text-center">

                      <CarFront
                        size={50}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-4 font-bold">
                        No Vehicles Found
                      </p>

                      <p className="mt-2 text-sm text-slate-500">
                        No matching vehicle records.
                      </p>

                    </div>

                  ) : (

                    <div className="space-y-3">

                      <p className="mb-3 text-xs text-slate-500">

                        {filteredVehicles.length} vehicles found

                      </p>

                      {filteredVehicles.map(
                        (vehicle) => (

                          <button
                            key={vehicle.vehicleId}
                            type="button"
                            onClick={() =>
                              handleVehicleSelection(
                                vehicle
                              )
                            }
                            className="group flex w-full items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-red-400 hover:bg-red-50"
                          >

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-red-600">

                              <CarFront size={25} />

                            </div>

                            <div className="min-w-0 flex-1">

                              <p className="font-bold text-slate-900">

                                {vehicle.make} {vehicle.model}

                              </p>

                              <p className="mt-1 text-xs text-slate-500">

                                #{vehicle.vehicleId}
                                {" · "}
                                {vehicle.manufactureYear}
                                {" · "}
                                {vehicle.registrationNumber ||
                                  "Unregistered"}

                              </p>

                            </div>

                            <ChevronRight
                              size={18}
                              className="shrink-0 text-slate-400 group-hover:text-red-600"
                            />

                          </button>

                        )
                      )}

                    </div>

                  )}

                </>

              ) : (

                /* SELECTED VEHICLE INFORMATION */

                <>

                  <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-5">

                    <div className="flex items-center gap-4">

                      <div className="rounded-xl bg-white p-4 text-red-600">

                        <CarFront size={32} />

                      </div>

                      <div>

                        <h3 className="text-lg font-black">

                          {selectedVehicle.make}
                          {" "}
                          {selectedVehicle.model}

                        </h3>

                        <p className="mt-2 text-sm text-slate-500">

                          Vehicle #{selectedVehicle.vehicleId}
                          {" · "}
                          {selectedVehicle.manufactureYear}

                        </p>

                      </div>

                    </div>

                  </div>

                  {/* DELETE CONFIRMATION */}

                  {activeAction === "delete" && (

                    <>

                      <div className="rounded-xl border border-red-200 bg-red-50 p-5">

                        <Trash2
                          size={30}
                          className="mb-4 text-red-600"
                        />

                        <h3 className="font-black text-red-700">
                          Confirm Vehicle Deletion
                        </h3>

                        <p className="mt-3 text-sm leading-6 text-red-600">

                          Are you sure you want to delete
                          this vehicle? This action cannot
                          be undone. The database will
                          reject deletion if the vehicle
                          is linked to protected auction records.

                        </p>

                      </div>

                      <div className="mt-6 flex justify-end gap-3">

                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => {
                            setSelectedVehicle(null);
                            setActionError("");
                          }}
                          className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold"
                        >
                          Back
                        </button>

                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => void deleteVehicle()}
                          className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                        >

                          {processing ? (

                            <LoaderCircle
                              size={17}
                              className="animate-spin"
                            />

                          ) : (

                            <Trash2 size={17} />

                          )}

                          {processing
                            ? "Deleting..."
                            : "Confirm Delete"}

                        </button>

                      </div>

                    </>

                  )}

                  {/* VEHICLE TRANSFER */}

                  {activeAction === "transfer" && (

                    <>

                      <div className="mb-5">

                        <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                          Current Yard
                        </p>

                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">

                          <p className="font-bold">

                            {yards.find(
                              (yard) =>
                                yard.yardLocationId ===
                                selectedVehicle.yardLocationId
                            )?.locationName ||
                              `Yard #${selectedVehicle.yardLocationId}`}

                          </p>

                        </div>

                      </div>

                      <label className="block">

                        <span className="mb-2 block text-sm font-bold">
                          Destination Yard
                        </span>

                        <select
                          value={destinationYard}
                          disabled={processing}
                          onChange={(event) =>
                            setDestinationYard(
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-red-500"
                        >

                          <option value="">
                            Select Destination Yard
                          </option>

                          {yards
                            .filter(
                              (yard) =>
                                yard.yardLocationId !==
                                selectedVehicle.yardLocationId
                            )
                            .map((yard) => (

                              <option
                                key={yard.yardLocationId}
                                value={String(
                                  yard.yardLocationId
                                )}
                              >

                                {yard.locationName}

                              </option>

                            ))}

                        </select>

                      </label>

                      {yards.filter(
                        (yard) =>
                          yard.yardLocationId !==
                          selectedVehicle.yardLocationId
                      ).length === 0 && (

                        <p className="mt-3 text-sm text-red-600">
                          No alternative yard locations available.
                        </p>

                      )}

                      <div className="mt-6 flex justify-end gap-3">

                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => {
                            setSelectedVehicle(null);
                            setDestinationYard("");
                            setActionError("");
                          }}
                          className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold"
                        >
                          Back
                        </button>

                        <button
                          type="button"
                          disabled={
                            processing ||
                            !destinationYard
                          }
                          onClick={() =>
                            void transferVehicle()
                          }
                          className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                        >

                          {processing ? (

                            <LoaderCircle
                              size={17}
                              className="animate-spin"
                            />

                          ) : (

                            <ArrowRightLeft size={17} />

                          )}

                          {processing
                            ? "Transferring..."
                            : "Confirm Transfer"}

                        </button>

                      </div>

                    </>

                  )}

                </>

              )}

            </div>

            {/* MODAL FOOTER */}

            <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-5 py-3">

              <p className="text-center text-[11px] text-slate-500">
                Vehicle &amp; Consignor Management — MySQL Database
              </p>

            </div>

          </div>

        </div>

      )}

    </>
  );
}