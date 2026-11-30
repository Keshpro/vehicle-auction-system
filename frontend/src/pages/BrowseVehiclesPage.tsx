import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  Search,
  CarFront,
  ArrowRight,
  SlidersHorizontal,
  X,
  Grid3X3,
  Gavel,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Globe2,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Plus,
} from "lucide-react";

import BrandCard from "../components/vehicles/BrandCard";

import {
  vehicleBrands,
  vehicleCategories,
} from "../data/vehicleBrands";

// ==========================================
// CONFIGURATION
// ==========================================

const INITIAL_VISIBLE_BRANDS = 18;

const DISPLAY =
  "[font-family:'Barlow_Condensed',sans-serif]";

const CLIP_SM =
  "[clip-path:polygon(0_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%)]";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// INTERFACES
// ==========================================

interface Vehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
}

interface CatalogueBrand {
  name: string;
  country: string;
  category: string;
  originalBrand?: (typeof vehicleBrands)[number];
  totalVehicles: number;
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function BrowseVehiclesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [showAll, setShowAll] = useState(false);

  const [availableOnly, setAvailableOnly] =
    useState(false);

  const [vehicles, setVehicles] =
    useState<Vehicle[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  // ==========================================
  // LOAD REAL VEHICLE INVENTORY
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadVehicles() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/vehicles`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load inventory (${response.status}).`
          );
        }

        const data: Vehicle[] =
          await response.json();

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid vehicle API response."
          );
        }

        if (!controller.signal.aborted) {
          setVehicles(data);
        }

      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setVehicles([]);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle inventory."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadVehicles();

    return () => controller.abort();

  }, [reloadKey]);

  // ==========================================
  // DATABASE BRAND COUNTS
  // ==========================================

  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();

    vehicles.forEach((vehicle) => {
      const key =
        vehicle.make.trim().toLowerCase();

      counts.set(
        key,
        (counts.get(key) ?? 0) + 1
      );
    });

    return counts;

  }, [vehicles]);

  // ==========================================
  // MERGE CATALOGUE WITH DATABASE BRANDS
  // ==========================================

  const allBrands = useMemo(() => {
    const catalogue =
      new Map<string, CatalogueBrand>();

    vehicleBrands.forEach((brand) => {
      const key =
        brand.name.trim().toLowerCase();

      catalogue.set(key, {
        name: brand.name,
        country: brand.country,
        category: brand.category,
        originalBrand: brand,
        totalVehicles:
          brandCounts.get(key) ?? 0,
      });
    });

    // Automatically include newly registered
    // brands that do not exist in the catalogue.

    vehicles.forEach((vehicle) => {
      const name = vehicle.make.trim();

      const key = name.toLowerCase();

      if (!name || catalogue.has(key)) {
        return;
      }

      catalogue.set(key, {
        name,
        country: "Not specified",
        category: "Other",
        totalVehicles:
          brandCounts.get(key) ?? 0,
      });
    });

    return Array.from(catalogue.values());

  }, [vehicles, brandCounts]);

  // ==========================================
  // FILTER BRANDS
  // ==========================================

  const filteredBrands = useMemo(() => {
    const term =
      search.trim().toLowerCase();

    let result = allBrands.filter((brand) => {
      const matchesSearch =
        brand.name.toLowerCase().includes(term) ||
        brand.country.toLowerCase().includes(term);

      const matchesCategory =
        category === "All" ||
        brand.category === category;

      const matchesAvailability =
        !availableOnly ||
        brand.totalVehicles > 0;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability
      );
    });

    if (sort === "az") {
      result = [...result].sort(
        (a, b) =>
          a.name.localeCompare(b.name)
      );
    }

    if (sort === "za") {
      result = [...result].sort(
        (a, b) =>
          b.name.localeCompare(a.name)
      );
    }

    if (sort === "inventory") {
      result = [...result].sort(
        (a, b) =>
          b.totalVehicles - a.totalVehicles ||
          a.name.localeCompare(b.name)
      );
    }

    return result;

  }, [
    allBrands,
    search,
    category,
    sort,
    availableOnly,
  ]);

  const visibleBrands = showAll
    ? filteredBrands
    : filteredBrands.slice(
        0,
        INITIAL_VISIBLE_BRANDS
      );

  const remainingBrands = Math.max(
    0,
    filteredBrands.length -
      INITIAL_VISIBLE_BRANDS
  );

  const activeBrands = allBrands.filter(
    (brand) => brand.totalVehicles > 0
  ).length;

  const categories = Array.from(
    new Set([
      "All",
      ...vehicleCategories,
      "Other",
    ])
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

  function selectBrand(brand: string) {
    navigate(
      `/vehicles/brand/${encodeURIComponent(brand)}`
    );
  }

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setSort("default");
    setAvailableOnly(false);
    setShowAll(false);
  }

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#7f7f7f] text-white">

      <link
        href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,800;1,700;1,800;1,900&display=swap"
        rel="stylesheet"
      />

      {/* HERO */}

      <section
        className="relative overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(90deg,rgba(11,16,32,.98),rgba(11,16,32,.85),rgba(11,16,32,.35)),url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=85')",
        }}
      >

        <div className="pointer-events-none absolute -right-24 top-0 hidden h-full w-40 -skew-x-12 bg-yellow-400/90 md:block" />

        <div className="pointer-events-none absolute -right-4 top-0 hidden h-full w-6 -skew-x-12 bg-red-600 md:block" />

        <div className="relative mx-auto max-w-7xl px-5 py-14 md:px-8 md:py-20">

          <div className="max-w-3xl">

            <div className="mb-4 inline-block -skew-x-12 bg-yellow-400 px-4 py-1">

              <span className="inline-block skew-x-12 text-xs font-black uppercase tracking-[0.2em] text-slate-900">
                Explore Our Marketplace
              </span>

            </div>

            <h1
              className={`${DISPLAY} text-5xl font-black italic uppercase leading-[0.9] md:text-7xl`}
            >

              Browse Vehicles

              <span className="block text-yellow-400">
                By Brand
              </span>

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 md:text-base">

              Discover vehicles from leading Japanese,
              European, American, Korean, Chinese and
              international automotive manufacturers.

            </p>

            {/* REAL INVENTORY STATISTICS */}

            <div className="mt-8 flex flex-wrap gap-4">

              <HeroStat
                icon={<Globe2 size={26} />}
                value={String(allBrands.length)}
                label="Catalogue Brands"
              />

              <HeroStat
                icon={<CarFront size={26} />}
                value={
                  loading
                    ? "..."
                    : error
                    ? "—"
                    : String(vehicles.length)
                }
                label="Registered Vehicles"
              />

              <HeroStat
                icon={<Grid3X3 size={26} />}
                value={
                  loading
                    ? "..."
                    : error
                    ? "—"
                    : String(activeBrands)
                }
                label="Brands With Vehicles"
              />

            </div>

            {/* BRAND SEARCH */}

            <div
              className={`mt-8 flex max-w-2xl items-center gap-2 bg-slate-900/90 p-2 ring-1 ring-white/10 ${CLIP_SM}`}
            >

              <Search
                size={21}
                className="ml-3 shrink-0 text-yellow-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setShowAll(false);
                }}
                placeholder="Search Toyota, Honda, BMW..."
                aria-label="Search vehicle brands"
                className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-slate-500"
              />

              {search && (

                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="p-2 text-slate-400 hover:text-yellow-400"
                >
                  <X size={18} />
                </button>

              )}

              <a
                href="#vehicle-brands"
                className="flex shrink-0 -skew-x-12 items-center gap-2 bg-yellow-400 px-5 py-3 text-sm font-black uppercase text-slate-900 transition hover:bg-red-600 hover:text-white"
              >

                <Search
                  size={17}
                  className="skew-x-12"
                />

                <span className="hidden skew-x-12 sm:inline">
                  Search
                </span>

              </a>

            </div>

          </div>

        </div>

      </section>

      {/* BRAND CATALOGUE */}

      <section
        id="vehicle-brands"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 md:px-8"
      >

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">

          <div>

            <div className="flex items-center gap-3">

              <span className="h-10 w-2 -skew-x-12 bg-yellow-400" />

              <h2
                className={`${DISPLAY} text-4xl font-black italic uppercase md:text-5xl`}
              >

                Explore Vehicle Brands

              </h2>

            </div>

            <p className="mt-3 text-sm text-slate-200">

              Choose a brand to browse registered
              vehicles from our database.

            </p>

          </div>

          <div className="flex flex-wrap items-center gap-3">

            <SlidersHorizontal
              size={18}
              className="text-yellow-400"
            />

            <select
              value={sort}
              aria-label="Sort vehicle brands"
              onChange={(event) => {
                setSort(event.target.value);
                setShowAll(false);
              }}
              className="border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white outline-none focus:border-yellow-400"
            >

              <option value="default">
                Catalogue Order
              </option>

              <option value="inventory">
                Most Registered Vehicles
              </option>

              <option value="az">
                Brand Name: A - Z
              </option>

              <option value="za">
                Brand Name: Z - A
              </option>

            </select>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setReloadKey((key) => key + 1)
              }
              className="flex items-center gap-2 bg-slate-900 px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >

              <RefreshCw
                size={17}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh

            </button>

          </div>

        </div>

        {/* API STATUS */}

        {error && (

          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center gap-3 border border-red-500/40 bg-red-950 p-4 text-sm text-red-200"
          >

            <AlertCircle size={20} />

            <span className="flex-1">
              {error}. Brand catalogue is still
              available, but inventory counts
              could not be loaded.
            </span>

            <button
              type="button"
              onClick={() =>
                setReloadKey((key) => key + 1)
              }
              className="font-bold text-yellow-400"
            >

              Retry

            </button>

          </div>

        )}

        {/* CATEGORY FILTERS */}

        <div className="mb-7 flex flex-wrap gap-2">

          {categories.map((item) => (

            <button
              key={item}
              type="button"
              onClick={() => {
                setCategory(item);
                setShowAll(false);
              }}
              className={`-skew-x-12 px-5 py-2.5 text-xs font-black uppercase tracking-wider transition sm:text-sm ${
                category === item
                  ? "bg-yellow-400 text-slate-900"
                  : "border border-slate-700 bg-slate-900 text-slate-300 hover:text-yellow-400"
              }`}
            >

              <span className="inline-block skew-x-12">
                {item}
              </span>

            </button>

          ))}

        </div>

        {/* RESULTS TOOLBAR */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-yellow-400 bg-slate-900 px-5 py-4">

          <div className="flex items-center gap-2 text-sm text-slate-400">

            <Grid3X3
              size={18}
              className="text-yellow-400"
            />

            Showing

            <span className="font-black text-yellow-400">
              {visibleBrands.length}
            </span>

            of {filteredBrands.length} brands

          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">

            <input
              type="checkbox"
              checked={availableOnly}
              disabled={loading || Boolean(error)}
              onChange={(event) => {
                setAvailableOnly(
                  event.target.checked
                );
                setShowAll(false);
              }}
              className="h-4 w-4 accent-yellow-400"
            />

            Only brands with vehicles

          </label>

          {(search ||
            category !== "All" ||
            sort !== "default" ||
            availableOnly) && (

            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-2 text-xs font-bold uppercase text-red-400"
            >

              <X size={16} />

              Clear Filters

            </button>

          )}

        </div>

        {/* BRAND GRID */}

        {filteredBrands.length > 0 ? (

          <>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {visibleBrands.map((brand) => (

                <div
                  key={brand.name.toLowerCase()}
                  className="relative flex flex-col"
                >

                  {/* EXISTING BRAND CARD */}

                  {brand.originalBrand ? (

                    <BrandCard
                      brand={brand.originalBrand}
                      onSelect={() =>
                        selectBrand(brand.name)
                      }
                    />

                  ) : (

                    /* NEW DATABASE BRAND */

                    <button
                      type="button"
                      onClick={() =>
                        selectBrand(brand.name)
                      }
                      className="flex min-h-[250px] w-full flex-col items-center justify-center border border-slate-700 bg-slate-900 p-6 transition hover:border-yellow-400"
                    >

                      <CarFront
                        size={65}
                        className="text-yellow-400"
                      />

                      <h3
                        className={`${DISPLAY} mt-5 text-3xl font-black uppercase`}
                      >

                        {brand.name}

                      </h3>

                      <p className="mt-3 text-xs text-slate-400">

                        Registered Manufacturer

                      </p>

                      <span className="mt-5 flex items-center gap-2 text-sm font-bold text-yellow-400">

                        View Vehicles

                        <ArrowRight size={17} />

                      </span>

                    </button>

                  )}

                  {/* LIVE DATABASE VEHICLE COUNT */}

                  <div className="flex items-center justify-between border-t border-slate-700 bg-slate-900 px-4 py-3">

                    <div className="flex items-center gap-2 text-xs">

                      <CarFront
                        size={17}
                        className="text-yellow-400"
                      />

                      {loading ? (

                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                        />

                      ) : error ? (

                        <span className="text-slate-400">
                          Count unavailable
                        </span>

                      ) : (

                        <span
                          className={
                            brand.totalVehicles > 0
                              ? "font-bold text-yellow-400"
                              : "text-slate-400"
                          }
                        >

                          {brand.totalVehicles} Vehicles

                        </span>

                      )}

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        selectBrand(brand.name)
                      }
                      className="flex items-center gap-1 text-xs font-bold text-white hover:text-yellow-400"
                    >

                      Browse

                      <ArrowRight size={15} />

                    </button>

                  </div>

                </div>

              ))}

            </div>

            {/* VIEW MORE */}

            {filteredBrands.length >
              INITIAL_VISIBLE_BRANDS && (

              <div className="mt-10 flex flex-col items-center gap-3">

                <button
                  type="button"
                  onClick={() =>
                    setShowAll((value) => !value)
                  }
                  className="flex -skew-x-12 items-center gap-3 bg-yellow-400 px-9 py-4 text-sm font-black uppercase text-slate-900 transition hover:bg-red-600 hover:text-white"
                >

                  <span className="skew-x-12">

                    {showAll
                      ? "Show Less Brands"
                      : `View All ${filteredBrands.length} Brands`}

                  </span>

                  {showAll ? (

                    <ChevronUp
                      size={19}
                      className="skew-x-12"
                    />

                  ) : (

                    <ChevronDown
                      size={19}
                      className="skew-x-12"
                    />

                  )}

                </button>

                {!showAll && (

                  <p className="text-xs text-slate-200">

                    {remainingBrands} more brands

                  </p>

                )}

              </div>

            )}

          </>

        ) : (

          <div className="bg-slate-900 px-6 py-16 text-center">

            <Search
              size={40}
              className="mx-auto text-yellow-400"
            />

            <h3
              className={`${DISPLAY} mt-5 text-3xl font-black uppercase`}
            >

              No Vehicle Brands Found

            </h3>

            <p className="mt-3 text-slate-400">

              Try another brand name or category.

            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 bg-yellow-400 px-7 py-3 font-black text-slate-900"
            >

              Clear Filters

            </button>

          </div>

        )}

      </section>

      {/* VEHICLE MANAGEMENT CTA */}

      <section className="bg-[#0b1020] py-12">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 md:px-8">

          <div>

            <h2
              className={`${DISPLAY} text-4xl font-black italic uppercase`}
            >

              Vehicle Inventory Management

            </h2>

            <p className="mt-3 text-sm text-slate-400">

              Register vehicles, manage consignors
              and view inventory statistics.

            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <Link
              to="/vehicles/manage"
              className="border border-yellow-400 px-6 py-3 font-bold text-yellow-400 hover:bg-yellow-400/10"
            >

              Manage Vehicles

            </Link>

            <Link
              to="/vehicles/add"
              className="inline-flex items-center gap-2 bg-yellow-400 px-6 py-3 font-bold text-slate-900"
            >

              <Plus size={18} />

              Register Vehicle

            </Link>

          </div>

        </div>

      </section>

      {/* FEATURES */}

      <section className="border-t border-slate-800 bg-[#0e1428] py-16">

        <div className="mx-auto max-w-7xl px-5 md:px-8">

          <div className="mb-10 text-center">

            <h2
              className={`${DISPLAY} text-4xl font-black italic uppercase md:text-5xl`}
            >

              A Better Way to Explore Vehicles

            </h2>

          </div>

          <div className="grid gap-6 md:grid-cols-3">

            {[
              {
                icon: CarFront,
                title: "Explore Global Brands",
                description:
                  "Browse international vehicle manufacturers.",
              },
              {
                icon: Gavel,
                title: "Auction Experience",
                description:
                  "Discover vehicle listings and explore timed online auctions.",
              },
              {
                icon: ShieldCheck,
                title: "Detailed Vehicle Information",
                description:
                  "Review vehicle specifications and listing details before bidding.",
              },
            ].map(
              ({
                icon: Icon,
                title,
                description,
              }) => (

                <div
                  key={title}
                  className={`bg-slate-900 p-7 transition hover:-translate-y-1 ${CLIP_SM}`}
                >

                  <div className="flex h-14 w-14 -skew-x-12 items-center justify-center bg-yellow-400 text-slate-900">

                    <Icon
                      size={27}
                      className="skew-x-12"
                    />

                  </div>

                  <h3
                    className={`${DISPLAY} mt-5 text-2xl font-black italic uppercase`}
                  >

                    {title}

                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-400">

                    {description}

                  </p>

                </div>

              )
            )}

          </div>

        </div>

      </section>

      {/* AUCTION CTA */}

      <section className="bg-red-600 py-14">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 md:px-8">

          <div>

            <h2
              className={`${DISPLAY} text-4xl font-black italic uppercase md:text-5xl`}
            >

              Ready to Join a Vehicle Auction?

            </h2>

            <p className="mt-3 text-sm text-red-50">

              Explore live auctions and discover
              the bidding experience.

            </p>

          </div>

          <Link
            to="/auctions"
            className="flex items-center gap-3 bg-slate-900 px-8 py-4 text-sm font-black uppercase transition hover:bg-white hover:text-slate-900"
          >

            Explore Live Auctions

            <ArrowRight size={19} />

          </Link>

        </div>

      </section>

    </div>
  );
}

// ==========================================
// REUSABLE HERO STAT
// ==========================================

function HeroStat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 border-l-4 border-yellow-400 bg-white/5 py-3 pl-4 pr-6">

      <div className="text-yellow-400">

        {icon}

      </div>

      <div>

        <p
          className={`${DISPLAY} text-3xl font-black italic leading-none`}
        >

          {value}

        </p>

        <p className="mt-1 text-[11px] uppercase tracking-widest text-slate-400">

          {label}

        </p>

      </div>

    </div>
  );
}