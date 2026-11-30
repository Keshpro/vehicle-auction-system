import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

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

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// INTERFACES
// ==========================================

interface Vehicle {
  vehicleId: number;
  consignorId: number;
  yardLocationId: number;
  registrationNumber: string | null;
  chassisNumber: string;
  make: string;
  model: string;
  manufactureYear: number;
  mileageKm: number | null;
  colour: string | null;
  fuelType: string | null;
  transmission: string | null;
  description: string | null;
}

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
// INITIAL FORM
// ==========================================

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
// COMMON API REQUEST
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
        `Failed to load records (${response.status}).`
    );
  }

  return response.json() as Promise<T>;
}

// ==========================================
// CONVERT VEHICLE TO FORM DATA
// ==========================================

function toFormData(
  vehicle: Vehicle
): VehicleFormData {
  return {
    consignorId: String(vehicle.consignorId),

    yardLocationId: String(vehicle.yardLocationId),

    registrationNumber:
      vehicle.registrationNumber ?? "",

    chassisNumber:
      vehicle.chassisNumber ?? "",

    make:
      vehicle.make ?? "",

    model:
      vehicle.model ?? "",

    manufactureYear:
      String(vehicle.manufactureYear),

    mileageKm:
      vehicle.mileageKm == null
        ? ""
        : String(vehicle.mileageKm),

    colour:
      vehicle.colour ?? "",

    fuelType:
      vehicle.fuelType ?? "",

    transmission:
      vehicle.transmission ?? "",

    description:
      vehicle.description ?? "",
  };
}

// ==========================================
// EDIT VEHICLE PAGE
// ==========================================

export default function EditVehiclePage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const [form, setForm] =
    useState<VehicleFormData>(initialForm);

  const [consignors, setConsignors] =
    useState<Consignor[]>([]);

  const [yardLocations, setYardLocations] =
    useState<YardLocation[]>([]);

  const [vehicleLoading, setVehicleLoading] =
    useState(true);

  const [consignorLoading, setConsignorLoading] =
    useState(true);

  const [yardLoading, setYardLoading] =
    useState(true);

  const [loadingError, setLoadingError] =
    useState("");

  const [consignorError, setConsignorError] =
    useState("");

  const [yardError, setYardError] =
    useState("");

  const [saveError, setSaveError] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [reloadKey, setReloadKey] =
    useState(0);

  // ==========================================
  // LOAD EXISTING VEHICLE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadVehicle() {
      setVehicleLoading(true);
      setLoadingError("");
      setSaveError("");

      if (
        !id ||
        !/^[1-9]\d*$/.test(id) ||
        Number(id) > 2147483647
      ) {
        setLoadingError("Invalid vehicle ID.");
        setVehicleLoading(false);
        return;
      }

      try {
        const vehicle = await fetchRecords<Vehicle>(
          `/api/vehicles/${id}`,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setForm(toFormData(vehicle));
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setLoadingError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle."
        );
      } finally {
        if (!controller.signal.aborted) {
          setVehicleLoading(false);
        }
      }
    }

    void loadVehicle();

    return () => controller.abort();
  }, [id]);

  // ==========================================
  // LOAD CONSIGNORS AND YARD LOCATIONS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadConsignors() {
      setConsignorLoading(true);
      setConsignorError("");

      try {
        const data = await fetchRecords<Consignor[]>(
          "/api/consignors",
          controller.signal
        );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid consignor API response."
          );
        }

        if (!controller.signal.aborted) {
          setConsignors(data);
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
      setYardLoading(true);
      setYardError("");

      try {
        const data = await fetchRecords<YardLocation[]>(
          "/api/yard-locations",
          controller.signal
        );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid yard location API response."
          );
        }

        if (!controller.signal.aborted) {
          setYardLocations(data);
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
  // SELECTED CONSIGNOR AND YARD
  // ==========================================

  const selectedConsignor = consignors.find(
    (item) =>
      item.consignorId === Number(form.consignorId)
  );

  const selectedYard = yardLocations.find(
    (item) =>
      item.yardLocationId === Number(form.yardLocationId)
  );

  // Preserve existing fuel and transmission values
  // even if they are not in the standard options.

  const fuelOptions = Array.from(
    new Set(
      [
        "Petrol",
        "Diesel",
        "Hybrid",
        "Electric",
        "Other",
        form.fuelType,
      ].filter(Boolean)
    )
  );

  const transmissionOptions = Array.from(
    new Set(
      [
        "Automatic",
        "Manual",
        "CVT",
        "Semi-Automatic",
        form.transmission,
      ].filter(Boolean)
    )
  );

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

    setSaveError("");
  }

  // ==========================================
  // UPDATE VEHICLE
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      saving ||
      vehicleLoading ||
      consignorLoading ||
      yardLoading ||
      loadingError
    ) {
      return;
    }

    setSaveError("");

    if (
      !id ||
      !/^[1-9]\d*$/.test(id) ||
      Number(id) > 2147483647
    ) {
      setSaveError("Invalid vehicle ID.");
      return;
    }

    const consignorId =
      Number(form.consignorId);

    const yardLocationId =
      Number(form.yardLocationId);

    const manufactureYear =
      Number(form.manufactureYear);

    // Validate consignor

    const consignorExists = consignors.some(
      (item) =>
        item.consignorId === consignorId
    );

    if (
      !Number.isInteger(consignorId) ||
      consignorId <= 0 ||
      !consignorExists
    ) {
      setSaveError(
        "Please select a valid consignor."
      );

      return;
    }

    // Validate yard location

    const yardExists = yardLocations.some(
      (item) =>
        item.yardLocationId === yardLocationId
    );

    if (
      !Number.isInteger(yardLocationId) ||
      yardLocationId <= 0 ||
      !yardExists
    ) {
      setSaveError(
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
      setSaveError(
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
      setSaveError(
        "Please enter a valid mileage."
      );

      return;
    }

    // Validate required fields

    if (
      !form.chassisNumber.trim() ||
      !form.make.trim() ||
      !form.model.trim()
    ) {
      setSaveError(
        "Please complete all required vehicle fields."
      );

      return;
    }

    if (
      form.chassisNumber.trim().length > 50 ||
      form.make.trim().length > 50 ||
      form.model.trim().length > 50
    ) {
      setSaveError(
        "Chassis number, brand and model must not exceed 50 characters."
      );

      return;
    }

    if (
      form.registrationNumber.trim().length > 30 ||
      form.colour.trim().length > 30 ||
      form.fuelType.trim().length > 30 ||
      form.transmission.trim().length > 30
    ) {
      setSaveError(
        "Registration number, colour, fuel type and transmission must not exceed 30 characters."
      );

      return;
    }

    // ==========================================
    // BUILD UPDATE REQUEST
    // ==========================================

    const request = {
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
        form.fuelType.trim() || null,

      transmission:
        form.transmission.trim() || null,

      description:
        form.description.trim() || null,
    };

    setSaving(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/vehicles/${id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          credentials: "include",

          body: JSON.stringify(request),
        }
      );

      if (!response.ok) {
        const result = await response
          .json()
          .catch(() => null);

        let message =
          `Failed to update vehicle (${response.status}).`;

        if (response.status === 401) {
          message =
            "Login is required or Demo Mode is disabled.";
        }

        if (response.status === 403) {
          message =
            "You do not have permission to update vehicles.";
        }

        if (response.status === 404) {
          message =
            "Vehicle not found.";
        }

        if (response.status === 409) {
          message =
            "Registration or chassis number already exists.";
        }

        throw new Error(
          result?.message ||
          result?.title ||
          message
        );
      }

      navigate(`/vehicles/${id}`, {
        replace: true,

        state: {
          success:
            "Vehicle updated successfully.",
        },
      });
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Unable to update vehicle."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (vehicleLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b0b0d] text-white">

        <Loader2
          size={40}
          className="animate-spin text-red-500"
        />

        <p className="text-zinc-400">
          Loading vehicle information...
        </p>

      </main>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (loadingError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0b0d] px-5 text-center text-white">

        <AlertCircle
          size={48}
          className="text-red-500"
        />

        <h1 className="mt-5 text-2xl font-bold">
          Unable to Edit Vehicle
        </h1>

        <p className="mt-3 text-zinc-400">
          {loadingError}
        </p>

        <Link
          to="/vehicles/manage"
          className="mt-6 rounded-lg bg-red-600 px-6 py-3 font-semibold hover:bg-red-700"
        >
          Back to Vehicle Management
        </Link>

      </main>
    );
  }

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0d] px-5 py-12 text-white">

      <div className="mx-auto max-w-5xl">

        {/* BACK BUTTON */}

        <Link
          to={`/vehicles/${id}`}
          className="mb-8 inline-flex items-center gap-2 text-zinc-400 transition hover:text-red-400"
        >

          <ArrowLeft size={18} />

          Back to Vehicle Details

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
              Edit Vehicle
            </h1>

            <p className="mt-2 text-sm text-zinc-400">
              Update vehicle #{id} information in the
              auction database.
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
              Vehicle Update Information
            </p>

            <p className="mt-1 text-xs leading-6 text-zinc-400">
              Existing vehicle information has been loaded
              from the database. Select a registered
              consignor and yard location, modify the
              required fields and save your changes.
              Vehicle photos are managed separately.
            </p>

          </div>

        </div>

        {/* EDIT VEHICLE FORM */}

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
                  saving
                }
                onClick={() =>
                  setReloadKey(
                    (previous) => previous + 1
                  )
                }
                className="text-xs text-red-400 hover:underline disabled:opacity-50"
              >
                Refresh Database Records
              </button>

            </div>

            <div className="grid gap-6 md:grid-cols-2">

              {/* CONSIGNOR */}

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
                      saving ||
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

                    {form.consignorId &&
                      !selectedConsignor && (

                        <option
                          value={form.consignorId}
                          disabled
                        >
                          Current consignor #{form.consignorId}
                          {" — "}
                          Unavailable
                        </option>

                      )}

                    {consignors.map((item) => (

                      <option
                        key={item.consignorId}
                        value={String(item.consignorId)}
                      >

                        #{item.consignorId}
                        {" — "}
                        {item.name}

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
                      No registered consignors found.
                    </p>

                  )}

                {selectedConsignor && (

                  <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">

                    <p className="text-sm font-medium text-green-400">
                      {selectedConsignor.name}
                    </p>

                    <p className="mt-1 text-xs text-zinc-400">
                      Consignor ID:{" "}
                      {selectedConsignor.consignorId}
                    </p>

                    {selectedConsignor.phone && (

                      <p className="mt-1 text-xs text-zinc-400">
                        Phone: {selectedConsignor.phone}
                      </p>

                    )}

                  </div>

                )}

              </Field>

              {/* YARD LOCATION */}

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
                      saving ||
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

                    {form.yardLocationId &&
                      !selectedYard && (

                        <option
                          value={form.yardLocationId}
                          disabled
                        >
                          Current yard #{form.yardLocationId}
                          {" — "}
                          Unavailable
                        </option>

                      )}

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
                      No yard locations found.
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
                  disabled={saving}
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
                  disabled={saving}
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

              {/* VEHICLE BRAND */}

              <Field label="Vehicle Brand" required>

                <input
                  required
                  name="make"
                  maxLength={50}
                  value={form.make}
                  onChange={handleChange}
                  disabled={saving}
                  className={inputClass}
                />

              </Field>

              {/* VEHICLE MODEL */}

              <Field label="Vehicle Model" required>

                <input
                  required
                  name="model"
                  maxLength={50}
                  value={form.model}
                  onChange={handleChange}
                  disabled={saving}
                  className={inputClass}
                />

              </Field>

              {/* MANUFACTURE YEAR */}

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
                  disabled={saving}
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
                  disabled={saving}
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
                  disabled={saving}
                  className={inputClass}
                />

              </Field>

              {/* FUEL TYPE */}

              <Field label="Fuel Type">

                <select
                  name="fuelType"
                  value={form.fuelType}
                  onChange={handleChange}
                  disabled={saving}
                  className={inputClass}
                >

                  <option value="">
                    Select Fuel Type
                  </option>

                  {fuelOptions.map((fuel) => (

                    <option
                      key={fuel}
                      value={fuel}
                    >
                      {fuel}
                    </option>

                  ))}

                </select>

              </Field>

              {/* TRANSMISSION */}

              <Field label="Transmission">

                <select
                  name="transmission"
                  value={form.transmission}
                  onChange={handleChange}
                  disabled={saving}
                  className={inputClass}
                >

                  <option value="">
                    Select Transmission
                  </option>

                  {transmissionOptions.map((item) => (

                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>

                  ))}

                </select>

              </Field>

            </div>

          </section>

          {/* ADDITIONAL INFORMATION */}

          <section>

            <h2 className="mb-6 border-b border-white/10 pb-4 text-xl font-semibold">
              Additional Information
            </h2>

            <Field label="Vehicle Description">

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                disabled={saving}
                rows={5}
                placeholder="Describe the vehicle..."
                className={inputClass}
              />

            </Field>

          </section>

          {/* ERROR MESSAGE */}

          {saveError && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >

              <AlertCircle
                size={19}
                className="shrink-0"
              />

              {saveError}

            </div>

          )}

          {/* ACTION BUTTONS */}

          <div className="flex flex-wrap justify-end gap-4 border-t border-white/10 pt-6">

            <Link
              to={`/vehicles/${id}`}
              className="rounded-lg border border-white/20 px-6 py-3 text-zinc-300 transition hover:bg-white/10"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                saving ||
                vehicleLoading ||
                consignorLoading ||
                yardLoading ||
                !selectedConsignor ||
                !selectedYard
              }
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-7 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {saving ? (

                <>

                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Saving Changes...

                </>

              ) : (

                <>

                  <Save size={18} />

                  Save Changes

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