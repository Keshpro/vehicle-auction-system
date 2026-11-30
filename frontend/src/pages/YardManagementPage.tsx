import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  type FormEvent,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowLeft,
  MapPin,
  Plus,
  Search,
  Pencil,
  Trash2,
  CarFront,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  X,
  Save,
  Eye,
  ArrowRightLeft,
  Warehouse,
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

interface YardLocation {
  yardLocationId: number;
  locationName: string;
  address: string | null;
  totalVehicles: number;
}

interface YardForm {
  locationName: string;
  address: string;
}

interface AssignedVehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  registrationNumber: string | null;
  consignorName: string | null;
  vehicleAge: number;
  coverPhoto: string | null;
}

interface InventoryVehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  yardLocationId: number;
}

// ==========================================
// INITIAL VALUES & STYLES
// ==========================================

const initialForm: YardForm = {
  locationName: "",
  address: "",
};

const inputClass =
  "w-full rounded-lg border border-white/10 " +
  "bg-[#101012] px-4 py-3 text-sm text-white " +
  "outline-none transition focus:border-[#c6a667] " +
  "disabled:opacity-50";

const goldButton =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg bg-[#c6a667] px-5 py-3 " +
  "font-semibold text-black transition " +
  "hover:bg-[#e5c785] disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg border border-white/10 px-4 py-3 " +
  "text-sm transition hover:border-[#c6a667] " +
  "disabled:opacity-50";

// ==========================================
// COMMON API REQUEST
// ==========================================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set(
      "Content-Type",
      "application/json"
    );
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

    let message =
      `Request failed (${response.status}).`;

    if (response.status === 401) {
      message =
        "Login is required or Demo Mode is disabled.";
    }

    if (response.status === 403) {
      message =
        "You do not have permission to perform this action.";
    }

    if (response.status === 404) {
      message = "Requested record was not found.";
    }

    if (response.status === 409) {
      message =
        "This yard is linked to existing vehicles or already exists.";
    }

    throw new Error(
      result?.message ||
      result?.title ||
      message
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
// MAIN PAGE
// ==========================================

export default function YardManagementPage() {
  const [yards, setYards] =
    useState<YardLocation[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Yard form

  const [showForm, setShowForm] = useState(false);

  const [form, setForm] =
    useState<YardForm>(initialForm);

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [formError, setFormError] =
    useState("");

  // Delete confirmation

  const [deleteTarget, setDeleteTarget] =
    useState<YardLocation | null>(null);

  // Assigned vehicles

  const [selectedYard, setSelectedYard] =
    useState<YardLocation | null>(null);

  const [assignedVehicles, setAssignedVehicles] =
    useState<AssignedVehicle[]>([]);

  const [vehiclesLoading, setVehiclesLoading] =
    useState(false);

  const [vehiclesError, setVehiclesError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // Vehicle transfer

  const [showTransfer, setShowTransfer] =
    useState(false);

  const [inventory, setInventory] =
    useState<InventoryVehicle[]>([]);

  const [inventoryLoading, setInventoryLoading] =
    useState(false);

  const [transferVehicleId, setTransferVehicleId] =
    useState("");

  const [destinationYardId, setDestinationYardId] =
    useState("");

  const [transferring, setTransferring] =
    useState(false);

  const [transferError, setTransferError] =
    useState("");

  // ==========================================
  // LOAD REAL YARD LOCATIONS
  // ==========================================

  const loadYards = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest<YardLocation[]>(
        "/api/yard-locations"
      );

      if (!Array.isArray(data)) {
        throw new Error("Invalid yard API response.");
      }

      setYards(data);

      setSelectedYard((previous) =>
        previous
          ? data.find(
              (yard) =>
                yard.yardLocationId ===
                previous.yardLocationId
            ) ?? null
          : null
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load yard locations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadYards();
  }, [loadYards]);

  // ==========================================
  // SEARCH YARD LOCATIONS
  // ==========================================

  const filteredYards = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return yards.filter((yard) =>
      [
        yard.yardLocationId,
        yard.locationName,
        yard.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [yards, search]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const totalVehicles = yards.reduce(
    (total, yard) =>
      total + yard.totalVehicles,
    0
  );

  const occupiedYards = yards.filter(
    (yard) => yard.totalVehicles > 0
  ).length;

  const emptyYards = yards.filter(
    (yard) => yard.totalVehicles === 0
  ).length;

  // ==========================================
  // LOAD VEHICLES ASSIGNED TO A YARD
  // ==========================================

  const selectedYardId =
    selectedYard?.yardLocationId;

  useEffect(() => {
    const controller = new AbortController();

    if (!selectedYardId) {
      return () => controller.abort();
    }

    setAssignedVehicles([]);
    setVehiclesLoading(true);
    setVehiclesError("");

    async function loadAssignedVehicles() {
      try {
        const data =
          await apiRequest<AssignedVehicle[]>(
            `/api/yard-locations/${selectedYardId}/vehicles`,
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid vehicle API response."
          );
        }

        if (!controller.signal.aborted) {
          setAssignedVehicles(data);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setVehiclesError(
          err instanceof Error
            ? err.message
            : "Unable to load assigned vehicles."
        );
      } finally {
        if (!controller.signal.aborted) {
          setVehiclesLoading(false);
        }
      }
    }

    void loadAssignedVehicles();

    return () => controller.abort();
  }, [selectedYardId, refreshKey]);

  // ==========================================
  // CREATE YARD FORM
  // ==========================================

  function openCreateForm() {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormError("");
    setShowForm(true);
  }

  // ==========================================
  // EDIT YARD FORM
  // ==========================================

  function openEditForm(yard: YardLocation) {
    setEditingId(yard.yardLocationId);

    setForm({
      locationName: yard.locationName,
      address: yard.address ?? "",
    });

    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setFormError("");
    setEditingId(null);
    setForm({ ...initialForm });
  }

  // ==========================================
  // CREATE / UPDATE YARD
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setFormError("");
    setSuccess("");

    const locationName =
      form.locationName.trim();

    const address = form.address.trim();

    if (!locationName) {
      setFormError("Yard location name is required.");
      return;
    }

    if (locationName.length > 100) {
      setFormError(
        "Location name cannot exceed 100 characters."
      );
      return;
    }

    if (address.length > 255) {
      setFormError(
        "Address cannot exceed 255 characters."
      );
      return;
    }

    const isEditing = editingId !== null;

    setSaving(true);

    try {
      await apiRequest(
        isEditing
          ? `/api/yard-locations/${editingId}`
          : "/api/yard-locations",
        {
          method: isEditing ? "PUT" : "POST",

          body: JSON.stringify({
            locationName,
            address: address || null,
          }),
        }
      );

      setSuccess(
        isEditing
          ? "Yard location updated successfully."
          : "Yard location created successfully."
      );

      setShowForm(false);
      setEditingId(null);
      setForm({ ...initialForm });

      await loadYards();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save yard location."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // DELETE YARD LOCATION
  // ==========================================

  async function handleDelete() {
    if (!deleteTarget || deleting) return;

    if (deleteTarget.totalVehicles > 0) {
      setError(
        "Cannot delete a yard with assigned vehicles."
      );

      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/yard-locations/${deleteTarget.yardLocationId}`,
        {
          method: "DELETE",
        }
      );

      setSuccess(
        `${deleteTarget.locationName} deleted successfully.`
      );

      setDeleteTarget(null);

      await loadYards();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete yard location."
      );

      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  // ==========================================
  // OPEN VEHICLE TRANSFER FORM
  // ==========================================

  function openTransferForm(
    vehicleId?: number
  ) {
    setSelectedYard(null);

    setTransferVehicleId(
      vehicleId ? String(vehicleId) : ""
    );

    setDestinationYardId("");
    setTransferError("");
    setShowTransfer(true);
  }

  // ==========================================
  // LOAD VEHICLES FOR TRANSFER
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    if (!showTransfer) {
      return () => controller.abort();
    }

    setInventory([]);
    setInventoryLoading(true);
    setTransferError("");

    async function loadInventory() {
      try {
        const data =
          await apiRequest<InventoryVehicle[]>(
            "/api/vehicles",
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid vehicle inventory response."
          );
        }

        if (!controller.signal.aborted) {
          setInventory(data);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setTransferError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle inventory."
        );
      } finally {
        if (!controller.signal.aborted) {
          setInventoryLoading(false);
        }
      }
    }

    void loadInventory();

    return () => controller.abort();
  }, [showTransfer]);

  // ==========================================
  // TRANSFER FORM INFORMATION
  // ==========================================

  const transferVehicle = inventory.find(
    (vehicle) =>
      vehicle.vehicleId ===
      Number(transferVehicleId)
  );

  const currentYard = yards.find(
    (yard) =>
      yard.yardLocationId ===
      transferVehicle?.yardLocationId
  );

  const availableDestinations = yards.filter(
    (yard) =>
      yard.yardLocationId !==
      transferVehicle?.yardLocationId
  );

  function closeTransferForm() {
    if (transferring) return;

    setShowTransfer(false);
    setTransferVehicleId("");
    setDestinationYardId("");
    setTransferError("");
  }

  // ==========================================
  // TRANSFER VEHICLE
  // ==========================================

  async function handleTransfer(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      transferring ||
      inventoryLoading
    ) {
      return;
    }

    setTransferError("");
    setSuccess("");

    const vehicleId =
      Number(transferVehicleId);

    const newYardLocationId =
      Number(destinationYardId);

    if (!transferVehicle) {
      setTransferError(
        "Please select a valid vehicle."
      );
      return;
    }

    if (
      !Number.isInteger(newYardLocationId) ||
      !yards.some(
        (yard) =>
          yard.yardLocationId ===
          newYardLocationId
      )
    ) {
      setTransferError(
        "Please select a valid destination yard."
      );
      return;
    }

    if (
      transferVehicle.yardLocationId ===
      newYardLocationId
    ) {
      setTransferError(
        "The destination must differ from the current yard."
      );
      return;
    }

    setTransferring(true);

    try {
      await apiRequest(
        "/api/yard-locations/transfer",
        {
          method: "PUT",

          body: JSON.stringify({
            vehicleId,
            newYardLocationId,
          }),
        }
      );

      setSuccess(
        `${transferVehicle.make} ${transferVehicle.model} transferred successfully.`
      );

      setShowTransfer(false);
      setTransferVehicleId("");
      setDestinationYardId("");

      setRefreshKey(
        (previous) => previous + 1
      );

      await loadYards();
    } catch (err: unknown) {
      setTransferError(
        err instanceof Error
          ? err.message
          : "Unable to transfer vehicle."
      );
    } finally {
      setTransferring(false);
    }
  }

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0c] text-white">

      <div className="mx-auto max-w-[1500px] px-5 py-10 md:px-8">

        {/* BACK BUTTON */}

        <Link
          to="/vehicles/manage"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-[#c6a667]"
        >
          <ArrowLeft size={18} />
          Back to Vehicle Management
        </Link>

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center justify-between gap-5">

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-[#c6a667]/10 p-4">

              <Warehouse
                size={32}
                className="text-[#c6a667]"
              />

            </div>

            <div>

              <p className="text-xs uppercase tracking-[0.3em] text-[#c6a667]">
                AUREUM AUCTIONS
              </p>

              <h1 className="mt-2 text-3xl font-bold">
                Yard Location Management
              </h1>

              <p className="mt-2 text-sm text-zinc-400">
                Manage vehicle storage locations and transfers.
              </p>

            </div>

          </div>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              disabled={loading || yards.length < 2}
              onClick={() => openTransferForm()}
              className={secondaryButton}
            >

              <ArrowRightLeft size={18} />

              Transfer Vehicle

            </button>

            <button
              type="button"
              onClick={openCreateForm}
              className={goldButton}
            >

              <Plus size={19} />

              Add Yard Location

            </button>

          </div>

        </header>

        {/* MODULE NAVIGATION */}

        <nav className="mb-8 flex flex-wrap gap-3">

          <Link
            to="/vehicles/manage"
            className={secondaryButton}
          >
            Vehicle Inventory
          </Link>

          <Link
            to="/vehicles/consignors"
            className={secondaryButton}
          >
            Consignors
          </Link>

          <Link
            to="/vehicles/yards"
            className="rounded-lg border border-[#c6a667] bg-[#c6a667]/10 px-4 py-3 text-sm text-[#c6a667]"
          >
            Yard Locations
          </Link>

          <Link
            to="/vehicles/reports"
            className={secondaryButton}
          >
            Reports & Statistics
          </Link>

        </nav>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          <StatCard
            label="Total Yard Locations"
            value={loading ? "..." : yards.length}
          />

          <StatCard
            label="Stored Vehicles"
            value={loading ? "..." : totalVehicles}
          />

          <StatCard
            label="Occupied Yards"
            value={loading ? "..." : occupiedYards}
          />

          <StatCard
            label="Empty Yards"
            value={loading ? "..." : emptyYards}
          />

        </div>

        {/* SUCCESS */}

        {success && (

          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400"
          >

            <CheckCircle2 size={20} />

            {success}

          </div>

        )}

        {/* ERROR */}

        {error && (

          <div
            role="alert"
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
          >

            <AlertCircle size={20} />

            {error}

          </div>

        )}

        {/* SEARCH */}

        <section className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-[#171719] p-5">

          <div className="relative min-w-[220px] flex-1">

            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
            />

            <input
              type="search"
              aria-label="Search yard locations"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search yard name, ID or address..."
              className={`${inputClass} pl-11`}
            />

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadYards()}
            className={secondaryButton}
          >

            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            Refresh

          </button>

        </section>

        {/* YARD TABLE */}

        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#171719]">

          <div className="border-b border-white/10 p-5">

            <h2 className="text-lg font-semibold">
              Registered Yard Locations
            </h2>

            <p className="mt-1 text-sm text-zinc-400">

              Showing {filteredYards.length} of{" "}
              {yards.length} yard locations

            </p>

          </div>

          {loading ? (

            <div className="flex flex-col items-center justify-center gap-4 py-24">

              <LoaderCircle
                size={40}
                className="animate-spin text-[#c6a667]"
              />

              <p className="text-sm text-zinc-400">
                Loading yard locations...
              </p>

            </div>

          ) : error && yards.length === 0 ? (

            <div className="py-20 text-center">

              <AlertCircle
                size={40}
                className="mx-auto text-red-400"
              />

              <h3 className="mt-4 text-lg font-semibold">
                Unable to Load Yard Locations
              </h3>

              <button
                type="button"
                onClick={() => void loadYards()}
                className={`mt-6 ${goldButton}`}
              >
                Try Again
              </button>

            </div>

          ) : filteredYards.length === 0 ? (

            <div className="py-20 text-center">

              <Warehouse
                size={55}
                className="mx-auto text-[#c6a667]/50"
              />

              <h3 className="mt-5 text-xl font-semibold">
                No Yard Locations Found
              </h3>

              <p className="mt-2 text-sm text-zinc-400">
                Create a yard location or change your search.
              </p>

              <button
                type="button"
                onClick={openCreateForm}
                className={`mt-6 ${goldButton}`}
              >

                <Plus size={18} />

                Add Yard Location

              </button>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px] text-left text-sm">

                <thead className="bg-[#101012] text-xs uppercase tracking-wider text-zinc-400">

                  <tr>
                    <th className="px-5 py-4">ID</th>
                    <th className="px-5 py-4">Yard Name</th>
                    <th className="px-5 py-4">Address</th>
                    <th className="px-5 py-4">Vehicles</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>

                </thead>

                <tbody>

                  {filteredYards.map((yard) => (

                    <tr
                      key={yard.yardLocationId}
                      className="border-t border-white/5 hover:bg-white/[0.03]"
                    >

                      <td className="px-5 py-5 text-[#c6a667]">
                        #{yard.yardLocationId}
                      </td>

                      <td className="px-5 py-5">

                        <div className="flex items-center gap-3">

                          <div className="rounded-lg bg-[#c6a667]/10 p-3">

                            <Warehouse
                              size={20}
                              className="text-[#c6a667]"
                            />

                          </div>

                          <span className="font-semibold">

                            {yard.locationName}

                          </span>

                        </div>

                      </td>

                      <td className="max-w-[280px] break-words px-5 py-5">

                        {yard.address || "—"}

                      </td>

                      <td className="px-5 py-5">

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedYard(yard)
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#c6a667]/10 px-3 py-2 text-[#c6a667]"
                        >

                          <CarFront size={16} />

                          {yard.totalVehicles}

                        </button>

                      </td>

                      <td className="px-5 py-5">

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs ${
                            yard.totalVehicles > 0
                              ? "bg-green-500/10 text-green-400"
                              : "bg-white/5 text-zinc-400"
                          }`}
                        >

                          {yard.totalVehicles > 0
                            ? "Occupied"
                            : "Empty"}

                        </span>

                      </td>

                      <td className="px-5 py-5">

                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            title="View assigned vehicles"
                            aria-label="View assigned vehicles"
                            onClick={() =>
                              setSelectedYard(yard)
                            }
                            className="rounded-lg border border-white/10 p-2.5 hover:border-[#c6a667]"
                          >

                            <Eye size={17} />

                          </button>

                          <button
                            type="button"
                            title="Edit yard"
                            aria-label="Edit yard"
                            onClick={() =>
                              openEditForm(yard)
                            }
                            className="rounded-lg border border-[#c6a667]/20 bg-[#c6a667]/10 p-2.5 text-[#c6a667]"
                          >

                            <Pencil size={17} />

                          </button>

                          <button
                            type="button"
                            disabled={
                              deleting ||
                              yard.totalVehicles > 0
                            }
                            title={
                              yard.totalVehicles > 0
                                ? "Cannot delete an occupied yard"
                                : "Delete yard"
                            }
                            aria-label="Delete yard"
                            onClick={() =>
                              setDeleteTarget(yard)
                            }
                            className="rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-30"
                          >

                            <Trash2 size={17} />

                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

        <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-zinc-500">

          <span>
            AUREUM AUCTIONS — Yard Location Management
          </span>

          <span>
            MySQL Database Integration
          </span>

        </footer>

      </div>

      {/* ================================== */}
      {/* CREATE / EDIT YARD MODAL */}
      {/* ================================== */}

      {showForm && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="yard-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#171719] p-7">

            <div className="mb-7 flex items-center justify-between">

              <h2
                id="yard-form-title"
                className="text-2xl font-bold"
              >

                {editingId === null
                  ? "Add Yard Location"
                  : "Edit Yard Location"}

              </h2>

              <button
                type="button"
                disabled={saving}
                onClick={closeForm}
                aria-label="Close form"
                className="text-zinc-400 hover:text-white"
              >

                <X size={24} />

              </button>

            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <label className="block">

                <span className="mb-2 block text-sm text-zinc-300">

                  Yard Location Name *

                </span>

                <input
                  required
                  maxLength={100}
                  disabled={saving}
                  value={form.locationName}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      locationName: event.target.value,
                    }))
                  }
                  placeholder="Enter yard location name"
                  className={inputClass}
                />

              </label>

              <label className="block">

                <span className="mb-2 block text-sm text-zinc-300">
                  Address
                </span>

                <textarea
                  rows={4}
                  maxLength={255}
                  disabled={saving}
                  value={form.address}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      address: event.target.value,
                    }))
                  }
                  placeholder="Enter yard address"
                  className={inputClass}
                />

              </label>

              {formError && (

                <p
                  role="alert"
                  className="rounded-lg bg-red-500/10 p-4 text-sm text-red-400"
                >

                  {formError}

                </p>

              )}

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">

                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className={secondaryButton}
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={goldButton}
                >

                  {saving ? (

                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  ) : (

                    <Save size={18} />

                  )}

                  {saving
                    ? "Saving..."
                    : editingId === null
                    ? "Create Yard"
                    : "Save Changes"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* ================================== */}
      {/* YARD DETAILS & ASSIGNED VEHICLES */}
      {/* ================================== */}

      {selectedYard && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="yard-details-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#171719] p-7">

            <div className="mb-7 flex items-start justify-between gap-4">

              <div>

                <p className="text-xs uppercase tracking-wider text-[#c6a667]">
                  Yard #{selectedYard.yardLocationId}
                </p>

                <h2
                  id="yard-details-title"
                  className="mt-2 text-2xl font-bold"
                >

                  {selectedYard.locationName}

                </h2>

                <p className="mt-3 flex items-center gap-2 text-sm text-zinc-400">

                  <MapPin size={17} />

                  {selectedYard.address ||
                    "Address not specified"}

                </p>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedYard(null)
                }
                aria-label="Close details"
                className="text-zinc-400 hover:text-white"
              >

                <X size={24} />

              </button>

            </div>

            <div className="mb-7 rounded-xl bg-[#c6a667]/10 p-5">

              <p className="text-sm text-zinc-400">
                Total Stored Vehicles
              </p>

              <p className="mt-2 text-3xl font-bold text-[#c6a667]">

                {selectedYard.totalVehicles}

              </p>

            </div>

            <h3 className="mb-5 text-lg font-semibold">
              Assigned Vehicles
            </h3>

            {vehiclesLoading ? (

              <div className="flex justify-center py-12">

                <LoaderCircle
                  size={35}
                  className="animate-spin text-[#c6a667]"
                />

              </div>

            ) : vehiclesError ? (

              <p className="rounded-lg bg-red-500/10 p-4 text-sm text-red-400">

                {vehiclesError}

              </p>

            ) : assignedVehicles.length === 0 ? (

              <div className="rounded-xl border border-white/10 py-12 text-center">

                <CarFront
                  size={45}
                  className="mx-auto text-zinc-600"
                />

                <p className="mt-4 text-sm text-zinc-400">
                  No vehicles stored in this yard.
                </p>

              </div>

            ) : (

              <div className="grid gap-4 sm:grid-cols-2">

                {assignedVehicles.map((vehicle) => (

                  <article
                    key={vehicle.vehicleId}
                    className="overflow-hidden rounded-xl border border-white/10 bg-[#101012]"
                  >

                    {vehicle.coverPhoto ? (

                      <img
                        src={vehicle.coverPhoto}
                        alt={`${vehicle.make} ${vehicle.model}`}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display =
                            "none";
                        }}
                        className="h-40 w-full object-cover"
                      />

                    ) : (

                      <div className="flex h-40 items-center justify-center bg-white/5">

                        <CarFront
                          size={45}
                          className="text-[#c6a667]/40"
                        />

                      </div>

                    )}

                    <div className="p-4">

                      <h4 className="font-semibold">

                        {vehicle.make} {vehicle.model}

                      </h4>

                      <p className="mt-2 text-sm text-zinc-400">

                        {vehicle.manufactureYear}
                        {" · "}
                        {vehicle.registrationNumber ||
                          "Unregistered"}

                      </p>

                      <p className="mt-2 text-xs text-zinc-500">

                        Consignor:{" "}
                        {vehicle.consignorName ||
                          "Unavailable"}

                      </p>

                      <div className="mt-5 flex flex-wrap gap-2">

                        <Link
                          to={`/vehicles/${vehicle.vehicleId}`}
                          className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:border-[#c6a667]"
                        >

                          View Vehicle

                        </Link>

                        <button
                          type="button"
                          disabled={yards.length < 2}
                          onClick={() =>
                            openTransferForm(
                              vehicle.vehicleId
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#c6a667]/10 px-3 py-2 text-xs text-[#c6a667] disabled:opacity-40"
                        >

                          <ArrowRightLeft size={15} />

                          Transfer

                        </button>

                      </div>

                    </div>

                  </article>

                ))}

              </div>

            )}

          </div>

        </div>

      )}

      {/* ================================== */}
      {/* VEHICLE TRANSFER MODAL */}
      {/* ================================== */}

      {showTransfer && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#171719] p-7">

            <div className="mb-7 flex items-start justify-between gap-4">

              <div>

                <div className="mb-4 inline-flex rounded-xl bg-[#c6a667]/10 p-3">

                  <ArrowRightLeft
                    size={26}
                    className="text-[#c6a667]"
                  />

                </div>

                <h2
                  id="transfer-title"
                  className="text-2xl font-bold"
                >

                  Transfer Vehicle

                </h2>

                <p className="mt-2 text-sm text-zinc-400">
                  Move a vehicle to another yard location.
                </p>

              </div>

              <button
                type="button"
                disabled={transferring}
                onClick={closeTransferForm}
                aria-label="Close transfer form"
                className="text-zinc-400 hover:text-white"
              >

                <X size={24} />

              </button>

            </div>

            <form
              onSubmit={handleTransfer}
              className="space-y-5"
            >

              {/* SELECT VEHICLE */}

              <label className="block">

                <span className="mb-2 block text-sm text-zinc-300">
                  Select Vehicle *
                </span>

                <select
                  required
                  disabled={
                    transferring ||
                    inventoryLoading
                  }
                  value={transferVehicleId}
                  onChange={(event) => {

                    setTransferVehicleId(
                      event.target.value
                    );

                    setDestinationYardId("");

                    setTransferError("");

                  }}
                  className={inputClass}
                >

                  <option value="">

                    {inventoryLoading
                      ? "Loading vehicles..."
                      : "Select Vehicle"}

                  </option>

                  {inventory.map((vehicle) => (

                    <option
                      key={vehicle.vehicleId}
                      value={String(vehicle.vehicleId)}
                    >

                      #{vehicle.vehicleId}
                      {" — "}
                      {vehicle.make} {vehicle.model}
                      {" ("}
                      {vehicle.manufactureYear}
                      {")"}

                    </option>

                  ))}

                </select>

              </label>

              {/* CURRENT YARD */}

              {transferVehicle && (

                <div className="rounded-xl border border-white/10 bg-white/5 p-4">

                  <p className="mb-2 text-xs uppercase tracking-wider text-zinc-400">

                    Current Yard Location

                  </p>

                  <div className="flex items-center gap-3">

                    <MapPin
                      size={22}
                      className="text-[#c6a667]"
                    />

                    <div>

                      <p className="font-semibold">

                        {currentYard?.locationName ||
                          `Yard #${transferVehicle.yardLocationId}`}

                      </p>

                      {currentYard?.address && (

                        <p className="mt-1 text-xs text-zinc-400">

                          {currentYard.address}

                        </p>

                      )}

                    </div>

                  </div>

                </div>

              )}

              {/* DESTINATION YARD */}

              <label className="block">

                <span className="mb-2 block text-sm text-zinc-300">

                  Destination Yard *

                </span>

                <select
                  required
                  disabled={
                    !transferVehicle ||
                    transferring ||
                    availableDestinations.length === 0
                  }
                  value={destinationYardId}
                  onChange={(event) =>
                    setDestinationYardId(
                      event.target.value
                    )
                  }
                  className={inputClass}
                >

                  <option value="">
                    Select Destination Yard
                  </option>

                  {availableDestinations.map((yard) => (

                    <option
                      key={yard.yardLocationId}
                      value={String(yard.yardLocationId)}
                    >

                      {yard.locationName}
                      {" — "}
                      {yard.totalVehicles} vehicles

                    </option>

                  ))}

                </select>

              </label>

              <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-4 text-xs leading-6 text-blue-300">

                The vehicle's yard assignment will be
                updated in the database. The vehicle
                and consignor records will remain unchanged.

              </div>

              {transferError && (

                <p
                  role="alert"
                  className="rounded-lg bg-red-500/10 p-4 text-sm text-red-400"
                >

                  {transferError}

                </p>

              )}

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">

                <button
                  type="button"
                  disabled={transferring}
                  onClick={closeTransferForm}
                  className={secondaryButton}
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={
                    transferring ||
                    inventoryLoading ||
                    !transferVehicle ||
                    !destinationYardId
                  }
                  className={goldButton}
                >

                  {transferring ? (

                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  ) : (

                    <ArrowRightLeft size={18} />

                  )}

                  {transferring
                    ? "Transferring..."
                    : "Confirm Transfer"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* ================================== */}
      {/* DELETE CONFIRMATION */}
      {/* ================================== */}

      {deleteTarget && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-yard-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#171719] p-7">

            <Trash2
              size={35}
              className="mb-5 text-red-400"
            />

            <h2
              id="delete-yard-title"
              className="text-xl font-bold"
            >

              Delete Yard Location?

            </h2>

            <p className="mt-4 text-sm leading-7 text-zinc-400">

              Are you sure you want to delete{" "}

              <strong className="text-white">

                {deleteTarget.locationName}

              </strong>

              ? This action cannot be undone.

            </p>

            <div className="mt-7 flex justify-end gap-3">

              <button
                type="button"
                disabled={deleting}
                onClick={() =>
                  setDeleteTarget(null)
                }
                className={secondaryButton}
              >

                Cancel

              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >

                {deleting && (

                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />

                )}

                {deleting
                  ? "Deleting..."
                  : "Confirm Delete"}

              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}

// ==========================================
// REUSABLE STATISTICS CARD
// ==========================================

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#171719] p-5">

      <p className="text-xs uppercase tracking-wider text-zinc-400">
        {label}
      </p>

      <p className="mt-3 text-3xl font-bold text-[#c6a667]">
        {value}
      </p>

    </div>
  );
}