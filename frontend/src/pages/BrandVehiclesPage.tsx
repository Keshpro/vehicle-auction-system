import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  CalendarDays,
  Fuel,
  Gauge,
  Search,
  SlidersHorizontal,
  RefreshCw,
  AlertCircle,
  Plus,
  Settings2,
  ImageOff,
  LoaderCircle,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const inputClass =
  "w-full rounded-xl border border-slate-200 " +
  "bg-white px-4 py-3 text-sm text-slate-700 " +
  "outline-none focus:border-red-500";

// ==========================================
// INTERFACES
// ==========================================

interface Vehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  mileageKm: number | null;
  registrationNumber: string | null;
  fuelType: string | null;
  transmission: string | null;
  colour: string | null;
  coverPhoto?: string | null;
}

interface VehiclePhoto {
  photoId: number;
  vehicleId: number;
  photoUrl: string;
  isCover: boolean;
  displayOrder: number;
}

// ==========================================
// API REQUEST
// ==========================================

async function fetchData<T>(
  endpoint: string,
  signal: AbortSignal
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
      signal,
    }
  );

  if (!response.ok) {
    const result = await response
      .json()
      .catch(() => null);

    throw new Error(
      result?.message ||
        result?.title ||
        `API request failed (${response.status}).`
    );
  }

  return response.json() as Promise<T>;
}

// ==========================================
// IMAGE URL VALIDATION
// ==========================================

function validImageUrl(
  value?: string | null
): string | null {
  if (!value?.trim()) {
    return null;
  }

  try {
    const url = new URL(value.trim());

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function BrandVehiclesPage() {
  const { brand } =
    useParams<{ brand: string }>();

  const selectedBrand = brand ?? "";

  // ==========================================
  // VEHICLE STATES
  // ==========================================

  const [vehicles, setVehicles] =
    useState<Vehicle[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  // ==========================================
  // FILTER STATES
  // ==========================================

  const [search, setSearch] =
    useState("");

  const [model, setModel] =
    useState("all");

  const [fuelType, setFuelType] =
    useState("all");

  const [transmission, setTransmission] =
    useState("all");

  const [yearFrom, setYearFrom] =
    useState("");

  const [yearTo, setYearTo] =
    useState("");

  const [sort, setSort] =
    useState("default");

  // ==========================================
  // LOAD VEHICLES FROM MYSQL API
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadVehicles() {
      setLoading(true);
      setError("");
      setVehicles([]);

      if (!selectedBrand.trim()) {
        setError("Invalid vehicle brand.");
        setLoading(false);
        return;
      }

      try {
        const data = await fetchData<Vehicle[]>(
          "/api/vehicles",
          controller.signal
        );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid vehicle API response."
          );
        }

        const brandVehicles = data.filter(
          (vehicle) =>
            vehicle.make?.trim().toLowerCase() ===
            selectedBrand.trim().toLowerCase()
        );

        if (!controller.signal.aborted) {
          setVehicles(brandVehicles);
        }

      } catch (err: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicles."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadVehicles();

    return () => controller.abort();

  }, [selectedBrand, reloadKey]);

  // ==========================================
  // RESET FILTERS WHEN BRAND CHANGES
  // ==========================================

  useEffect(() => {
    setSearch("");
    setModel("all");
    setFuelType("all");
    setTransmission("all");
    setYearFrom("");
    setYearTo("");
    setSort("default");

  }, [selectedBrand]);

  // ==========================================
  // DATABASE FILTER OPTIONS
  // ==========================================

  const models = useMemo(
    () =>
      Array.from(
        new Set(
          vehicles
            .map((vehicle) => vehicle.model)
            .filter(Boolean)
        )
      ).sort(),
    [vehicles]
  );

  const fuelTypes = useMemo(
    () =>
      Array.from(
        new Set(
          vehicles
            .map((vehicle) => vehicle.fuelType)
            .filter(
              (value): value is string =>
                Boolean(value)
            )
        )
      ).sort(),
    [vehicles]
  );

  const transmissions = useMemo(
    () =>
      Array.from(
        new Set(
          vehicles
            .map(
              (vehicle) => vehicle.transmission
            )
            .filter(
              (value): value is string =>
                Boolean(value)
            )
        )
      ).sort(),
    [vehicles]
  );

  const invalidYearRange =
    Boolean(
      yearFrom &&
      yearTo &&
      Number(yearFrom) > Number(yearTo)
    );

  // ==========================================
  // SEARCH, FILTER AND SORT VEHICLES
  // ==========================================

  const filteredVehicles = useMemo(() => {
    if (invalidYearRange) {
      return [];
    }

    const keyword =
      search.trim().toLowerCase();

    const result = vehicles.filter((vehicle) => {
      const searchableText = [
        vehicle.make,
        vehicle.model,
        vehicle.registrationNumber,
        vehicle.manufactureYear,
        vehicle.colour,
        vehicle.fuelType,
        vehicle.transmission,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchableText.includes(keyword);

      const matchesModel =
        model === "all" ||
        vehicle.model === model;

      const matchesFuel =
        fuelType === "all" ||
        vehicle.fuelType === fuelType;

      const matchesTransmission =
        transmission === "all" ||
        vehicle.transmission === transmission;

      const matchesMinYear =
        !yearFrom ||
        vehicle.manufactureYear >= Number(yearFrom);

      const matchesMaxYear =
        !yearTo ||
        vehicle.manufactureYear <= Number(yearTo);

      return (
        matchesSearch &&
        matchesModel &&
        matchesFuel &&
        matchesTransmission &&
        matchesMinYear &&
        matchesMaxYear
      );
    });

    if (sort === "newest") {
      result.sort(
        (a, b) =>
          b.manufactureYear - a.manufactureYear
      );
    }

    if (sort === "oldest") {
      result.sort(
        (a, b) =>
          a.manufactureYear - b.manufactureYear
      );
    }

    if (sort === "mileage") {
      result.sort((a, b) => {
        if (
          a.mileageKm == null &&
          b.mileageKm == null
        ) {
          return 0;
        }

        if (a.mileageKm == null) return 1;

        if (b.mileageKm == null) return -1;

        return a.mileageKm - b.mileageKm;
      });
    }

    if (sort === "model") {
      result.sort(
        (a, b) =>
          a.model.localeCompare(b.model)
      );
    }

    return result;

  }, [
    vehicles,
    search,
    model,
    fuelType,
    transmission,
    yearFrom,
    yearTo,
    sort,
    invalidYearRange,
  ]);

  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  function clearFilters() {
    setSearch("");
    setModel("all");
    setFuelType("all");
    setTransmission("all");
    setYearFrom("");
    setYearTo("");
    setSort("default");
  }

  const addVehicleUrl =
    `/vehicles/add?brand=${encodeURIComponent(
      selectedBrand
    )}`;

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#f7f8fb]">

      {/* HEADER */}

      <section className="bg-[#101827] px-5 py-12 text-white md:px-8">

        <div className="mx-auto max-w-7xl">

          <Link
            to="/vehicles"
            className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-red-400"
          >

            <ArrowLeft size={17} />

            All Vehicle Brands

          </Link>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-6">

            <div className="flex items-center gap-4">

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-600">

                <CarFront size={34} />

              </div>

              <div>

                <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-400">

                  Schokman &amp; Samerawickreme

                </p>

                <h1 className="mt-2 text-3xl font-black capitalize md:text-4xl">

                  {selectedBrand} Vehicles

                </h1>

                <p className="mt-2 text-sm text-slate-400">

                  Explore registered {selectedBrand}
                  {" "}vehicles and available models.

                </p>

              </div>

            </div>

            <Link
              to={addVehicleUrl}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-bold text-white transition hover:bg-red-700"
            >

              <Plus size={20} />

              Add {selectedBrand} Vehicle

            </Link>

          </div>

          {/* REAL DATABASE STATISTICS */}

          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">

            <HeaderStat
              label="Registered Vehicles"
              value={
                loading
                  ? "..."
                  : error
                  ? "—"
                  : String(vehicles.length)
              }
            />

            <HeaderStat
              label="Vehicle Models"
              value={
                loading
                  ? "..."
                  : error
                  ? "—"
                  : String(models.length)
              }
            />

            <HeaderStat
              label="Fuel Types"
              value={
                loading
                  ? "..."
                  : error
                  ? "—"
                  : String(fuelTypes.length)
              }
            />

            <HeaderStat
              label="Matching Vehicles"
              value={
                loading
                  ? "..."
                  : error
                  ? "—"
                  : String(filteredVehicles.length)
              }
            />

          </div>

        </div>

      </section>

      {/* MAIN CONTENT */}

      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">

        {/* SEARCH AND FILTER SECTION */}

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <SlidersHorizontal
                size={20}
                className="text-red-600"
              />

              <h2 className="text-lg font-bold text-slate-900">

                Search &amp; Filter Vehicles

              </h2>

            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setReloadKey(
                  (previous) => previous + 1
                )
              }
              className="inline-flex items-center gap-2 text-sm font-bold text-red-600 disabled:opacity-50"
            >

              <RefreshCw
                size={17}
                className={
                  loading ? "animate-spin" : ""
                }
              />

              Refresh

            </button>

          </div>

          {/* FILTER INPUTS */}

          <div className="grid gap-4 md:grid-cols-3">

            {/* SEARCH */}

            <div className="relative">

              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                aria-label="Search vehicles"
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search model or registration..."
                className={`${inputClass} pl-11`}
              />

            </div>

            {/* MODEL FILTER */}

            <select
              value={model}
              aria-label="Filter by vehicle model"
              onChange={(event) =>
                setModel(event.target.value)
              }
              className={inputClass}
            >

              <option value="all">
                All Models
              </option>

              {models.map((item) => (

                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>

              ))}

            </select>

            {/* FUEL FILTER */}

            <select
              value={fuelType}
              aria-label="Filter by fuel type"
              onChange={(event) =>
                setFuelType(event.target.value)
              }
              className={inputClass}
            >

              <option value="all">
                All Fuel Types
              </option>

              {fuelTypes.map((item) => (

                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>

              ))}

            </select>

            {/* TRANSMISSION FILTER */}

            <select
              value={transmission}
              aria-label="Filter by transmission"
              onChange={(event) =>
                setTransmission(event.target.value)
              }
              className={inputClass}
            >

              <option value="all">
                All Transmissions
              </option>

              {transmissions.map((item) => (

                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>

              ))}

            </select>

            {/* MINIMUM YEAR */}

            <input
              type="number"
              min={1886}
              max={new Date().getFullYear() + 1}
              step={1}
              value={yearFrom}
              aria-label="Minimum manufacture year"
              onChange={(event) =>
                setYearFrom(event.target.value)
              }
              placeholder="Year From"
              className={inputClass}
            />

            {/* MAXIMUM YEAR */}

            <input
              type="number"
              min={1886}
              max={new Date().getFullYear() + 1}
              step={1}
              value={yearTo}
              aria-label="Maximum manufacture year"
              onChange={(event) =>
                setYearTo(event.target.value)
              }
              placeholder="Year To"
              className={inputClass}
            />

          </div>

          {/* YEAR VALIDATION */}

          {invalidYearRange && (

            <p
              role="alert"
              className="mt-4 text-sm font-medium text-red-600"
            >

              Minimum year cannot exceed maximum year.

            </p>

          )}

          {/* RESULTS AND SORTING */}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">

            <p className="text-sm text-slate-500">

              Showing{" "}

              <strong className="text-slate-900">

                {filteredVehicles.length}

              </strong>

              {" "}of {vehicles.length} vehicles

            </p>

            <div className="flex flex-wrap items-center gap-4">

              <select
                value={sort}
                aria-label="Sort vehicles"
                onChange={(event) =>
                  setSort(event.target.value)
                }
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 outline-none"
              >

                <option value="default">
                  Default Order
                </option>

                <option value="newest">
                  Newest Manufacture Year
                </option>

                <option value="oldest">
                  Oldest Manufacture Year
                </option>

                <option value="mileage">
                  Lowest Mileage
                </option>

                <option value="model">
                  Model: A - Z
                </option>

              </select>

              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-bold text-red-600 transition hover:text-red-700"
              >

                Clear Filters

              </button>

            </div>

          </div>

        </section>

        {/* LOADING STATE */}

        {loading ? (

          <div className="flex flex-col items-center justify-center py-24">

            <LoaderCircle
              size={40}
              className="animate-spin text-red-600"
            />

            <p className="mt-4 text-sm text-slate-500">

              Loading {selectedBrand} vehicles...

            </p>

          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="rounded-2xl border border-red-200 bg-red-50 p-10 text-center">

            <AlertCircle
              size={40}
              className="mx-auto text-red-600"
            />

            <h3 className="mt-4 text-xl font-bold text-red-700">

              Unable to Load Vehicles

            </h3>

            <p className="mt-3 text-sm text-red-600">

              {error}

            </p>

            <button
              type="button"
              onClick={() =>
                setReloadKey(
                  (previous) => previous + 1
                )
              }
              className="mt-6 rounded-lg bg-red-600 px-6 py-3 font-bold text-white"
            >

              Try Again

            </button>

          </div>

        ) : filteredVehicles.length === 0 ? (

          /* EMPTY STATE */

          <div className="rounded-2xl bg-white px-6 py-20 text-center shadow-sm">

            <CarFront
              size={65}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-5 text-xl font-bold text-slate-900">

              No {selectedBrand} Vehicles Found

            </h3>

            <p className="mt-3 text-sm text-slate-500">

              {vehicles.length === 0
                ? "No vehicles from this brand have been registered yet."
                : "No vehicles match your selected filters."}

            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">

              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700"
              >

                Clear Filters

              </button>

              <Link
                to={addVehicleUrl}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white"
              >

                <Plus size={17} />

                Register Vehicle

              </Link>

            </div>

          </div>

        ) : (

          /* VEHICLE CARDS */

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

            {filteredVehicles.map((vehicle) => (

              <VehicleCard
                key={`${vehicle.vehicleId}-${reloadKey}`}
                vehicle={vehicle}
              />

            ))}

          </div>

        )}

      </div>

    </main>
  );
}

// ==========================================
// VEHICLE CARD WITH REAL DATABASE PHOTOS
// ==========================================

function VehicleCard({
  vehicle,
}: {
  vehicle: Vehicle;
}) {
  const [photoUrls, setPhotoUrls] =
    useState<string[]>([]);

  const [photoIndex, setPhotoIndex] =
    useState(0);

  const [photoLoading, setPhotoLoading] =
    useState(true);

  const [photoRequestError, setPhotoRequestError] =
    useState(false);

  // ==========================================
  // LOAD PHOTOS FROM VEHICLE PHOTOS TABLE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadCoverPhoto() {
      setPhotoLoading(true);
      setPhotoRequestError(false);
      setPhotoUrls([]);
      setPhotoIndex(0);

      try {

        // Retrieve actual photos registered
        // under the current vehicle ID.

        const photos =
          await fetchData<VehiclePhoto[]>(
            `/api/vehicles/${vehicle.vehicleId}/photos`,
            controller.signal
          );

        if (!Array.isArray(photos)) {
          throw new Error(
            "Invalid vehicle photo response."
          );
        }

        // Cover photo appears first.
        // Remaining photos are sorted by display order.

        const sortedPhotos = [...photos].sort(
          (a, b) =>
            Number(b.isCover) -
              Number(a.isCover) ||
            a.displayOrder -
              b.displayOrder ||
            a.photoId -
              b.photoId
        );

        // Use URLs saved in the MySQL database.

        const urls = sortedPhotos
          .map((photo) =>
            validImageUrl(photo.photoUrl)
          )
          .filter(
            (url): url is string =>
              url !== null
          );

        // Additional fallback if the vehicle API
        // already contains a cover photo URL.

        const fallback =
          validImageUrl(vehicle.coverPhoto);

        if (fallback) {
          urls.push(fallback);
        }

        const uniqueUrls =
          Array.from(new Set(urls));

        if (!controller.signal.aborted) {
          setPhotoUrls(uniqueUrls);
          setPhotoIndex(0);
        }

      } catch (err: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Vehicle photo loading error:",
          vehicle.vehicleId,
          err
        );

        const fallback =
          validImageUrl(vehicle.coverPhoto);

        setPhotoUrls(
          fallback ? [fallback] : []
        );

        setPhotoIndex(0);
        setPhotoRequestError(true);

      } finally {
        if (!controller.signal.aborted) {
          setPhotoLoading(false);
        }
      }
    }

    void loadCoverPhoto();

    return () => controller.abort();

  }, [
    vehicle.vehicleId,
    vehicle.coverPhoto,
  ]);

  // ==========================================
  // SELECT CURRENT COVER IMAGE
  // ==========================================

  const currentPhoto =
    photoUrls[photoIndex] ?? null;

  const allPhotosFailed =
    photoUrls.length > 0 &&
    photoIndex >= photoUrls.length;

  // ==========================================
  // HANDLE BROKEN IMAGE URL
  // ==========================================

  function handleImageError() {
    console.warn(
      "Vehicle image failed to load:",
      vehicle.vehicleId,
      currentPhoto
    );

    // If the cover image is broken,
    // automatically try the next saved image.

    setPhotoIndex(
      (previous) => previous + 1
    );
  }

  // ==========================================
  // VEHICLE CARD UI
  // ==========================================

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

      {/* ================================== */}
      {/* REAL COVER PHOTO SECTION */}
      {/* ================================== */}

      <Link
        to={`/vehicles/${vehicle.vehicleId}`}
        aria-label={`View ${vehicle.make} ${vehicle.model}`}
        className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-slate-100"
      >

        {/* LOADING PHOTO */}

        {photoLoading ? (

          <div className="flex flex-col items-center gap-3">

            <LoaderCircle
              size={30}
              className="animate-spin text-red-500"
            />

            <span className="text-xs text-slate-400">

              Loading vehicle photo...

            </span>

          </div>

        ) : currentPhoto ? (

          /* ACTUAL SAVED VEHICLE IMAGE */

          <img
            key={currentPhoto}
            src={currentPhoto}
            alt={`${vehicle.make} ${vehicle.model}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={handleImageError}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

        ) : (

          /* NO PHOTO OR BROKEN IMAGE */

          <div className="flex flex-col items-center gap-3 text-slate-400">

            {allPhotosFailed || photoRequestError ? (

              <ImageOff size={50} />

            ) : (

              <CarFront
                size={65}
                strokeWidth={1.2}
              />

            )}

            <span className="text-xs">

              {allPhotosFailed
                ? "Image unavailable"
                : photoRequestError
                ? "Unable to load photos"
                : "No photo registered"}

            </span>

          </div>

        )}

        {/* MANUFACTURE YEAR */}

        <div className="absolute left-4 top-4 z-10 rounded-md bg-[#101827]/90 px-3 py-2 text-xs font-bold text-white">

          {vehicle.manufactureYear}

        </div>

        {/* PHOTO COUNT */}

        {!photoLoading &&
          photoUrls.length > 0 &&
          currentPhoto && (

            <div className="absolute bottom-3 right-3 z-10 rounded-md bg-black/70 px-3 py-1.5 text-xs text-white">

              {photoUrls.length}{" "}

              {photoUrls.length === 1
                ? "Photo"
                : "Photos"}

            </div>

          )}

      </Link>

      {/* ================================== */}
      {/* VEHICLE INFORMATION */}
      {/* ================================== */}

      <div className="p-6">

        <p className="text-xs font-bold uppercase tracking-wider text-red-600">

          {vehicle.make}

        </p>

        <h3 className="mt-2 text-xl font-black text-slate-900">

          {vehicle.make} {vehicle.model}

        </h3>

        <p className="mt-2 text-xs text-slate-500">

          Vehicle #{vehicle.vehicleId}

          {vehicle.registrationNumber &&
            ` · ${vehicle.registrationNumber}`}

        </p>

        {/* SPECIFICATIONS */}

        <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-5">

          <Specification
            icon={
              <CalendarDays size={17} />
            }
            value={
              String(vehicle.manufactureYear)
            }
          />

          <Specification
            icon={
              <Gauge size={17} />
            }
            value={
              typeof vehicle.mileageKm === "number"
                ? `${vehicle.mileageKm.toLocaleString()} km`
                : "Mileage N/A"
            }
          />

          <Specification
            icon={
              <Fuel size={17} />
            }
            value={
              vehicle.fuelType || "Fuel N/A"
            }
          />

          <Specification
            icon={
              <Settings2 size={17} />
            }
            value={
              vehicle.transmission ||
              "Transmission N/A"
            }
          />

        </div>

        {/* COLOUR */}

        {vehicle.colour && (

          <p className="mt-4 text-xs text-slate-500">

            Colour:{" "}

            <strong className="text-slate-700">

              {vehicle.colour}

            </strong>

          </p>

        )}

        {/* VIEW VEHICLE BUTTON */}

        <Link
          to={`/vehicles/${vehicle.vehicleId}`}
          className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
        >

          View Vehicle Details

          <ArrowRight size={17} />

        </Link>

      </div>

    </article>
  );
}

// ==========================================
// REUSABLE SPECIFICATION COMPONENT
// ==========================================

function Specification({
  icon,
  value,
}: {
  icon: ReactNode;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-600">

      <span className="shrink-0 text-red-500">

        {icon}

      </span>

      <span>

        {value}

      </span>

    </div>
  );
}

// ==========================================
// HEADER STATISTICS COMPONENT
// ==========================================

function HeaderStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">

      <p className="text-xs text-slate-400">

        {label}

      </p>

      <p className="mt-2 text-3xl font-black text-white">

        {value}

      </p>

    </div>
  );
}