import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  CarFront,
  Save,
  AlertCircle,
  Loader2,
  Info,
  MapPin,
  Users,
} from "lucide-react";

import {
  createVehicle,
  type VehicleRequest,
} from "../services/vehicleService";

// ==========================================
// INTERFACES
// ==========================================

interface VehicleFormData {
  consignorId: string;
  yardLocationId: string;
  registrationNumber: string;
  chassisNumber: string;
  make: string;
  model: string;
  manufactureYear: string;
  mileageKm: string;
  colour: string;
  fuelType: string;
  transmission: string;
  description: string;
}

interface Consignor {
  consignorId: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
}

interface YardLocation {
  yardLocationId: number;
  locationName: string;
  address: string | null;
}

// ==========================================
// CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const initialForm: VehicleFormData = {
  consignorId: "",
  yardLocationId: "",
  registrationNumber: "",
  chassisNumber: "",
  make: "",
  model: "",
  manufactureYear: "",
  mileageKm: "",
  colour: "",
  fuelType: "",
  transmission: "",
  description: "",
};

const inputClass =
  "w-full rounded-xl border border-white/15 " +
  "bg-[#222226] px-4 py-3 text-sm text-white " +
  "outline-none transition placeholder:text-zinc-500 " +
  "focus:border-red-500 focus:ring-2 focus:ring-red-500/10 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================
// COMMON DATABASE API REQUEST
// ==========================================

async function fetchRecords<T>(
  endpoint: string,
  signal: AbortSignal
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      method: "GET",
      credentials: "include",
      signal,
    }
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.message ||
        `Failed to load records (${response.status}).`
    );
  }

  return response.json() as Promise<T>;
}

// ==========================================
// ADD VEHICLE PAGE
// ==========================================

export default function AddVehiclePage() {
  const navigate = useNavigate();

  const [form, setForm] =
    useState<VehicleFormData>(initialForm);

  const [consignors, setConsignors] =
    useState<Consignor[]>([]);

  const [yardLocations, setYardLocations] =
    useState<YardLocation[]>([]);

  const [consignorLoading, setConsignorLoading] =
    useState(true);

  const [yardLoading, setYardLoading] =
    useState(true);

  const [consignorError, setConsignorError] =
    useState("");

  const [yardError, setYardError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  // ==========================================
  // LOAD REAL CONSIGNORS & YARD LOCATIONS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadConsignors() {
      try {
        setConsignorLoading(true);
        setConsignorError("");

        const data = await fetchRecords<Consignor[]>(
          "/api/consignors",
          controller.signal
        );

        if (!Array.isArray(data)) {
          throw new Error("Invalid consignor response.");
        }

        if (!controller.signal.aborted) {
          setConsignors(data);

          setForm((previous) => ({
            ...previous,
            consignorId: data.some(
              (item) =>
                item.consignorId ===
                Number(previous.consignorId)
            )
              ? previous.consignorId
              : "",
          }));
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setConsignors([]);

        setConsignorError(
          err instanceof Error
            ? err.message
            : "Unable to load consignors."
        );
      } finally {
        if (!controller.signal.aborted) {
          setConsignorLoading(false);
        }
      }
    }

    async function loadYardLocations() {
      try {
        setYardLoading(true);
        setYardError("");

        const data = await fetchRecords<YardLocation[]>(
          "/api/yard-locations",
          controller.signal
        );

        if (!Array.isArray(data)) {
          throw new Error("Invalid yard location response.");
        }

        if (!controller.signal.aborted) {
          setYardLocations(data);

          setForm((previous) => ({
            ...previous,
            yardLocationId: data.some(
              (item) =>
                item.yardLocationId ===
                Number(previous.yardLocationId)
            )
              ? previous.yardLocationId
              : "",
          }));
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setYardLocations([]);

        setYardError(
          err instanceof Error
            ? err.message
            : "Unable to load yard locations."
        );
      } finally {
        if (!controller.signal.aborted) {
          setYardLoading(false);
        }
      }
    }

    void loadConsignors();
    void loadYardLocations();

    return () => controller.abort();
  }, [reloadKey]);

  // ==========================================
  // HANDLE FORM CHANGES
  // ==========================================

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement |
      HTMLSelectElement |
      HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  // ==========================================
  // SELECTED RECORDS
  // ==========================================

  const selectedConsignor = consignors.find(
    (item) =>
      item.consignorId === Number(form.consignorId)
  );

  const selectedYard = yardLocations.find(
    (item) =>
      item.yardLocationId === Number(form.yardLocationId)
  );

  // ==========================================
  // SAVE VEHICLE TO MYSQL
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      loading ||
      consignorLoading ||
      yardLoading
    ) {
      return;
    }

    setError("");

    const consignorId =
      Number(form.consignorId);

    const yardLocationId =
      Number(form.yardLocationId);

    const manufactureYear =
      Number(form.manufactureYear);

    // Validate consignor against real database records

    const consignorExists = consignors.some(
      (item) => item.consignorId === consignorId
    );

    if (
      !Number.isInteger(consignorId) ||
      consignorId <= 0 ||
      !consignorExists
    ) {
      setError(
        "Please select a valid consignor from the list."
      );

      return;
    }

    // Validate yard against real database records

    const yardExists = yardLocations.some(
      (item) => item.yardLocationId === yardLocationId
    );

    if (
      !Number.isInteger(yardLocationId) ||
      yardLocationId <= 0 ||
      !yardExists
    ) {
      setError(
        "Please select a valid yard location."
      );

      return;
    }

    // Validate manufacture year

    if (
      !Number.isInteger(manufactureYear) ||
      manufactureYear < 1886 ||
      manufactureYear >
        new Date().getFullYear() + 1
    ) {
      setError(
        "Please enter a valid manufacture year."
      );

      return;
    }

    // Validate mileage

    const mileageKm =
      form.mileageKm.trim() === ""
        ? null
        : Number(form.mileageKm);

    if (
      mileageKm !== null &&
      (
        !Number.isInteger(mileageKm) ||
        mileageKm < 0 ||
        mileageKm > 2147483647
      )
    ) {
      setError("Please enter a valid mileage.");
      return;
    }

    // Validate required vehicle fields

    if (
      !form.chassisNumber.trim() ||
      !form.make.trim() ||
      !form.model.trim()
    ) {
      setError(
        "Please complete all required vehicle fields."
      );

      return;
    }

    if (
      form.chassisNumber.trim().length > 50 ||
      form.make.trim().length > 50 ||
      form.model.trim().length > 50
    ) {
      setError(
        "Chassis number, brand and model must not exceed 50 characters."
      );

      return;
    }

    // Build API request

    const request: VehicleRequest = {
      consignorId,
      yardLocationId,

      registrationNumber:
        form.registrationNumber.trim().toUpperCase() ||
        null,

      chassisNumber:
        form.chassisNumber.trim().toUpperCase(),

      make:
        form.make.trim(),

      model:
        form.model.trim(),

      manufactureYear,

      mileageKm,

      colour:
        form.colour.trim() || null,

      fuelType:
        form.fuelType || null,

      transmission:
        form.transmission || null,

      description:
        form.description.trim() || null,
    };

    try {
      setLoading(true);

      const response =
        await createVehicle(request);

      navigate("/vehicles/manage", {
        replace: true,
        state: {
          success:
            `Vehicle #${response.vehicleId} created successfully.`,
        },
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to register vehicle."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0d] px-5 py-12 text-white">

      <div className="mx-auto max-w-5xl">

        {/* BACK BUTTON */}

        <Link
          to="/vehicles/manage"
          className="mb-8 inline-flex items-center gap-2 text-zinc-400 transition hover:text-red-400"
        >
          <ArrowLeft size={18} />

          Back to Vehicle Management
        </Link>

        {/* PAGE HEADER */}

        <div className="mb-10 flex items-center gap-4">

          <div className="rounded-xl bg-red-600/10 p-4 text-red-500">
            <CarFront size={30} />
          </div>

          <div>

            <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Schokman &amp; Samerawickreme
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Register New Vehicle
            </h1>

            <p className="mt-2 text-sm text-zinc-400">
              Register vehicles directly into the auction database.
            </p>

          </div>

        </div>

        {/* INFORMATION */}

        <div className="mb-8 flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">

          <Info
            size={20}
            className="mt-0.5 shrink-0 text-blue-400"
          />

          <div>

            <p className="text-sm font-semibold text-blue-300">
              Vehicle Registration Information
            </p>

            <p className="mt-1 text-xs leading-6 text-zinc-400">
              Select a registered consignor and a yard
              location directly from the database.
              Vehicle images and auction pricing are
              managed separately.
            </p>

          </div>

        </div>

        {/* VEHICLE FORM */}

        <form
          onSubmit={handleSubmit}
          className="space-y-9 rounded-2xl border border-white/10 bg-[#171719] p-6 shadow-xl md:p-10"
        >

          {/* OWNERSHIP & LOCATION */}

          <section>

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">

              <h2 className="text-xl font-semibold">
                Ownership &amp; Location
              </h2>

              <button
                type="button"
                disabled={
                  consignorLoading ||
                  yardLoading ||
                  loading
                }
                onClick={() =>
                  setReloadKey((previous) => previous + 1)
                }
                className="text-xs text-red-400 hover:underline disabled:opacity-50"
              >
                Refresh Database Records
              </button>

            </div>

            <div className="grid gap-6 md:grid-cols-2">

              {/* CONSIGNOR DROPDOWN */}

              <Field label="Consignor" required>

                <div className="relative">

                  <Users
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-red-500"
                  />

                  <select
                    required
                    name="consignorId"
                    value={form.consignorId}
                    onChange={handleChange}
                    disabled={
                      loading ||
                      consignorLoading ||
                      consignors.length === 0
                    }
                    className={`${inputClass} pl-10`}
                  >

                    <option value="">

                      {consignorLoading
                        ? "Loading consignors..."
                        : consignors.length === 0
                        ? "No consignors available"
                        : "Select Consignor"}

                    </option>

                    {consignors.map((item) => (

                      <option
                        key={item.consignorId}
                        value={String(item.consignorId)}
                      >

                        #{item.consignorId} — {item.name}

                      </option>

                    ))}

                  </select>

                </div>

                {consignorError && (

                  <p
                    role="alert"
                    className="mt-2 text-xs text-red-400"
                  >
                    {consignorError}
                  </p>

                )}

                {!consignorLoading &&
                  !consignorError &&
                  consignors.length === 0 && (

                    <p className="mt-2 text-xs text-yellow-400">
                      Register a consignor before adding a vehicle.
                    </p>

                  )}

                {selectedConsignor && (

                  <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">

                    <p className="text-sm font-medium text-green-400">
                      {selectedConsignor.name}
                    </p>

                    <p className="mt-1 text-xs text-zinc-400">
                      Consignor ID: {selectedConsignor.consignorId}
                    </p>

                    {selectedConsignor.phone && (

                      <p className="mt-1 text-xs text-zinc-400">
                        Phone: {selectedConsignor.phone}
                      </p>

                    )}

                  </div>

                )}

              </Field>

              {/* YARD LOCATION DROPDOWN */}

              <Field label="Yard Location" required>

                <div className="relative">

                  <MapPin
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-red-500"
                  />

                  <select
                    required
                    name="yardLocationId"
                    value={form.yardLocationId}
                    onChange={handleChange}
                    disabled={
                      loading ||
                      yardLoading ||
                      yardLocations.length === 0
                    }
                    className={`${inputClass} pl-10`}
                  >

                    <option value="">

                      {yardLoading
                        ? "Loading locations..."
                        : yardLocations.length === 0
                        ? "No locations available"
                        : "Select Yard Location"}

                    </option>

                    {yardLocations.map((yard) => (

                      <option
                        key={yard.yardLocationId}
                        value={String(yard.yardLocationId)}
                      >

                        {yard.locationName}

                        {yard.address
                          ? ` — ${yard.address}`
                          : ""}

                      </option>

                    ))}

                  </select>

                </div>

                {yardError && (

                  <p
                    role="alert"
                    className="mt-2 text-xs text-red-400"
                  >
                    {yardError}
                  </p>

                )}

                {!yardLoading &&
                  !yardError &&
                  yardLocations.length === 0 && (

                    <p className="mt-2 text-xs text-yellow-400">
                      Create a yard location before adding a vehicle.
                    </p>

                  )}

                {selectedYard && (

                  <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">

                    <p className="text-sm font-medium text-green-400">
                      {selectedYard.locationName}
                    </p>

                    <p className="mt-1 text-xs text-zinc-400">
                      Yard ID: {selectedYard.yardLocationId}
                    </p>

                    {selectedYard.address && (

                      <p className="mt-1 text-xs text-zinc-400">
                        {selectedYard.address}
                      </p>

                    )}

                  </div>

                )}

              </Field>

            </div>

          </section>

          {/* VEHICLE IDENTIFICATION */}

          <section>

            <h2 className="mb-6 border-b border-white/10 pb-4 text-xl font-semibold">
              Vehicle Identification
            </h2>

            <div className="grid gap-6 md:grid-cols-2">

              <Field label="Registration Number">

                <input
                  name="registrationNumber"
                  maxLength={30}
                  value={form.registrationNumber}
                  onChange={handleChange}
                  placeholder="WP CAB-1234"
                  className={inputClass}
                />

              </Field>

              <Field label="Chassis Number" required>

                <input
                  required
                  name="chassisNumber"
                  maxLength={50}
                  value={form.chassisNumber}
                  onChange={handleChange}
                  placeholder="Enter unique chassis number"
                  className={inputClass}
                />

              </Field>

            </div>

          </section>

          {/* BASIC VEHICLE INFORMATION */}

          <section>

            <h2 className="mb-6 border-b border-white/10 pb-4 text-xl font-semibold">
              Basic Vehicle Information
            </h2>

            <div className="grid gap-6 md:grid-cols-2">

              {/* BRAND */}

              <Field label="Vehicle Brand" required>

                <input
                  required
                  name="make"
                  maxLength={50}
                  value={form.make}
                  onChange={handleChange}
                  placeholder="Toyota"
                  className={inputClass}
                />

              </Field>

              {/* MODEL */}

              <Field label="Vehicle Model" required>

                <input
                  required
                  name="model"
                  maxLength={50}
                  value={form.model}
                  onChange={handleChange}
                  placeholder="Prius"
                  className={inputClass}
                />

              </Field>

              {/* YEAR */}

              <Field label="Manufacture Year" required>

                <input
                  required
                  type="number"
                  name="manufactureYear"
                  min={1886}
                  max={new Date().getFullYear() + 1}
                  step={1}
                  value={form.manufactureYear}
                  onChange={handleChange}
                  placeholder="2020"
                  className={inputClass}
                />

              </Field>

              {/* MILEAGE */}

              <Field label="Mileage (km)">

                <input
                  type="number"
                  name="mileageKm"
                  min={0}
                  max={2147483647}
                  step={1}
                  value={form.mileageKm}
                  onChange={handleChange}
                  placeholder="45000"
                  className={inputClass}
                />

              </Field>

              {/* COLOUR */}

              <Field label="Colour">

                <input
                  name="colour"
                  maxLength={30}
                  value={form.colour}
                  onChange={handleChange}
                  placeholder="White"
                  className={inputClass}
                />

              </Field>

              {/* FUEL TYPE */}

              <Field label="Fuel Type">

                <select
                  name="fuelType"
                  value={form.fuelType}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="">
                    Select Fuel Type
                  </option>

                  <option value="Petrol">
                    Petrol
                  </option>

                  <option value="Diesel">
                    Diesel
                  </option>

                  <option value="Hybrid">
                    Hybrid
                  </option>

                  <option value="Electric">
                    Electric
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </Field>

              {/* TRANSMISSION */}

              <Field label="Transmission">

                <select
                  name="transmission"
                  value={form.transmission}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="">
                    Select Transmission
                  </option>

                  <option value="Automatic">
                    Automatic
                  </option>

                  <option value="Manual">
                    Manual
                  </option>

                  <option value="CVT">
                    CVT
                  </option>

                  <option value="Semi-Automatic">
                    Semi-Automatic
                  </option>

                </select>

              </Field>

            </div>

          </section>

          {/* DESCRIPTION */}

          <section>

            <h2 className="mb-6 border-b border-white/10 pb-4 text-xl font-semibold">
              Additional Information
            </h2>

            <Field label="Vehicle Description">

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={5}
                placeholder="Describe the vehicle condition and features..."
                className={inputClass}
              />

            </Field>

          </section>

          {/* ERROR MESSAGE */}

          {error && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >

              <AlertCircle
                size={19}
                className="shrink-0"
              />

              {error}

            </div>

          )}

          {/* ACTION BUTTONS */}

          <div className="flex flex-wrap justify-end gap-4 border-t border-white/10 pt-6">

            <Link
              to="/vehicles/manage"
              className="rounded-lg border border-white/20 px-6 py-3 text-zinc-300 transition hover:bg-white/10"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                loading ||
                consignorLoading ||
                yardLoading ||
                consignors.length === 0 ||
                yardLocations.length === 0 ||
                !selectedConsignor ||
                !selectedYard
              }
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-7 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {loading ? (

                <>

                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Saving Vehicle...

                </>

              ) : (

                <>

                  <Save size={18} />

                  Register Vehicle

                </>

              )}

            </button>

          </div>

        </form>

      </div>

    </main>
  );
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm font-medium text-zinc-300">

        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}

      </span>

      {children}

    </label>
  );
}