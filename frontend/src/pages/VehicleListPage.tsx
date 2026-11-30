import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  getVehicles,
  type Vehicle,
} from "../services/vehicleService";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// Dashboard statistics interface

interface DashboardSummary {
  totalVehicles: number;
  totalConsignors: number;
  totalYards: number;
  totalPhotos: number;
  totalBrands: number;
  vehiclesInAuctions: number;
  unassignedVehicles: number;
}

// Common styles

const inputClass =
  "w-full rounded-lg border border-white/10 " +
  "bg-[#101012] px-4 py-3 text-sm text-white " +
  "outline-none focus:border-[#c6a667]";

const navigationClass =
  "rounded-lg border border-white/10 bg-white/5 " +
  "px-4 py-3 text-sm hover:border-[#c6a667] " +
  "transition";

const goldButtonClass =
  "rounded-lg bg-[#c6a667] px-5 py-3 " +
  "font-semibold text-black hover:bg-[#ddc58d] " +
  "transition";

// Load dashboard summary

async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const response = await fetch(
    `${API_BASE_URL}/api/vehicle-reports/summary`,
    {
      credentials: "include",
    }
  );

  if (!response.ok) {
    throw new Error("Unable to load dashboard statistics.");
  }

  return response.json() as Promise<DashboardSummary>;
}

// Delete vehicle

async function removeVehicle(id: number): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/vehicles/${id}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.message ||
        `Unable to delete vehicle (${response.status}).`
    );
  }
}

export default function VehicleListPage() {
  // ==========================================
  // STATE
  // ==========================================

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [summary, setSummary] =
    useState<DashboardSummary | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [reportError, setReportError] = useState("");

  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [brand, setBrand] = useState("");

  const [fuelType, setFuelType] = useState("");

  const [transmission, setTransmission] = useState("");

  const [minYear, setMinYear] = useState("");

  const [maxYear, setMaxYear] = useState("");

  const [deleteTarget, setDeleteTarget] =
    useState<Vehicle | null>(null);

  const [deleting, setDeleting] = useState(false);

  // ==========================================
  // LOAD DATABASE DATA
  // ==========================================

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setReportError("");

    try {
      const vehicleData = await getVehicles();

      setVehicles(vehicleData);

      try {
        const dashboardData =
          await fetchDashboardSummary();

        setSummary(dashboardData);
      } catch {
        setSummary(null);

        setReportError(
          "Dashboard statistics are currently unavailable."
        );
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load vehicle records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ==========================================
  // FILTER OPTIONS
  // ==========================================

  const brands = useMemo(() => {
    return Array.from(
      new Set(
        vehicles
          .map((vehicle) => vehicle.make)
          .filter(Boolean)
      )
    ).sort();
  }, [vehicles]);

  const fuelTypes = useMemo(() => {
    return Array.from(
      new Set(
        vehicles
          .map((vehicle) => vehicle.fuelType)
          .filter(
            (value): value is string =>
              typeof value === "string" &&
              value.length > 0
          )
      )
    ).sort();
  }, [vehicles]);

  const transmissions = useMemo(() => {
    return Array.from(
      new Set(
        vehicles
          .map((vehicle) => vehicle.transmission)
          .filter(
            (value): value is string =>
              typeof value === "string" &&
              value.length > 0
          )
      )
    ).sort();
  }, [vehicles]);

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredVehicles = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return vehicles.filter((vehicle) => {
      const searchableText = [
        vehicle.make,
        vehicle.model,
        vehicle.registrationNumber,
        vehicle.chassisNumber,
        vehicle.colour,
        vehicle.manufactureYear,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !keyword || searchableText.includes(keyword);

      const matchesBrand =
        !brand || vehicle.make === brand;

      const matchesFuel =
        !fuelType || vehicle.fuelType === fuelType;

      const matchesTransmission =
        !transmission ||
        vehicle.transmission === transmission;

      const matchesMinYear =
        !minYear ||
        vehicle.manufactureYear >= Number(minYear);

      const matchesMaxYear =
        !maxYear ||
        vehicle.manufactureYear <= Number(maxYear);

      return (
        matchesSearch &&
        matchesBrand &&
        matchesFuel &&
        matchesTransmission &&
        matchesMinYear &&
        matchesMaxYear
      );
    });
  }, [
    vehicles,
    search,
    brand,
    fuelType,
    transmission,
    minYear,
    maxYear,
  ]);

  // ==========================================
  // RESET FILTERS
  // ==========================================

  function resetFilters() {
    setSearch("");
    setBrand("");
    setFuelType("");
    setTransmission("");
    setMinYear("");
    setMaxYear("");
  }

  // ==========================================
  // DELETE VEHICLE
  // ==========================================

  async function handleDelete() {
    if (!deleteTarget || deleting) {
      return;
    }

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await removeVehicle(deleteTarget.vehicleId);

      setSuccess(
        `${deleteTarget.make} ${deleteTarget.model} deleted successfully.`
      );

      setDeleteTarget(null);

      await loadData();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete vehicle."
      );

      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const stats = [
    {
      label: "Total Vehicles",
      value: summary?.totalVehicles ?? vehicles.length,
    },
    {
      label: "Vehicle Brands",
      value: summary?.totalBrands ?? brands.length,
    },
    {
      label: "Consignors",
      value: summary?.totalConsignors ?? "—",
    },
    {
      label: "Yard Locations",
      value: summary?.totalYards ?? "—",
    },
    {
      label: "Vehicle Photos",
      value: summary?.totalPhotos ?? "—",
    },
    {
      label: "In Auctions",
      value: summary?.vehiclesInAuctions ?? "—",
    },
  ];

  const invalidYearRange =
    minYear !== "" &&
    maxYear !== "" &&
    Number(minYear) > Number(maxYear);

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0c] text-white">

      <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-8">

        {/* HEADER */}

        <header className="mb-10 flex flex-wrap items-center justify-between gap-5">

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-[#c6a667]">
              AUREUM AUCTIONS
            </p>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Vehicle Management
            </h1>

            <p className="mt-3 text-sm text-gray-400">
              Manage vehicle inventory, consignors,
              yard locations and vehicle records.
            </p>
          </div>

          <Link
            to="/vehicles/add"
            className={goldButtonClass}
          >
            + Add Vehicle
          </Link>

        </header>

        {/* NAVIGATION */}

        <nav className="mb-8 flex flex-wrap gap-3">

          <Link
            to="/vehicles"
            className={navigationClass}
          >
            Browse Brands
          </Link>

          <Link
            to="/vehicles/manage"
            className="rounded-lg border border-[#c6a667] bg-[#c6a667]/10 px-4 py-3 text-sm text-[#c6a667]"
          >
            Vehicle Inventory
          </Link>

          <Link
            to="/vehicles/consignors"
            className={navigationClass}
          >
            Consignor Management
          </Link>

          <Link
            to="/vehicles/yards"
            className={navigationClass}
          >
            Yard Locations
          </Link>

          <Link
            to="/vehicles/reports"
            className={navigationClass}
          >
            Reports & Statistics
          </Link>

        </nav>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">

          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-white/10 bg-[#141416] p-5"
            >
              <p className="text-xs uppercase tracking-wider text-gray-400">
                {stat.label}
              </p>

              <p className="mt-3 text-3xl font-bold text-[#c6a667]">
                {loading ? "..." : stat.value}
              </p>
            </div>
          ))}

        </div>

        {/* MESSAGES */}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {reportError && (
          <div className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4 text-sm text-yellow-400">
            {reportError}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400"
          >
            {success}
          </div>
        )}

        {/* SEARCH AND FILTER PANEL */}

        <section className="mb-8 rounded-xl border border-white/10 bg-[#141416] p-5">

          <div className="mb-5 flex items-center justify-between gap-3">

            <h2 className="text-lg font-semibold">
              Search & Filters
            </h2>

            <button
              type="button"
              onClick={resetFilters}
              className="text-sm text-[#c6a667] hover:underline"
            >
              Reset Filters
            </button>

          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {/* SEARCH */}

            <div className="lg:col-span-3">

              <label
                htmlFor="vehicle-search"
                className="mb-2 block text-xs text-gray-400"
              >
                Search Vehicles
              </label>

              <input
                id="vehicle-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search brand, model, registration or chassis number..."
                className={inputClass}
              />

            </div>

            {/* BRAND FILTER */}

            <div>

              <label
                htmlFor="brand"
                className="mb-2 block text-xs text-gray-400"
              >
                Brand
              </label>

              <select
                id="brand"
                value={brand}
                onChange={(event) =>
                  setBrand(event.target.value)
                }
                className={inputClass}
              >

                <option value="">
                  All Brands
                </option>

                {brands.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}

              </select>

            </div>

            {/* FUEL TYPE FILTER */}

            <div>

              <label
                htmlFor="fuel"
                className="mb-2 block text-xs text-gray-400"
              >
                Fuel Type
              </label>

              <select
                id="fuel"
                value={fuelType}
                onChange={(event) =>
                  setFuelType(event.target.value)
                }
                className={inputClass}
              >

                <option value="">
                  All Fuel Types
                </option>

                {fuelTypes.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}

              </select>

            </div>

            {/* TRANSMISSION FILTER */}

            <div>

              <label
                htmlFor="transmission"
                className="mb-2 block text-xs text-gray-400"
              >
                Transmission
              </label>

              <select
                id="transmission"
                value={transmission}
                onChange={(event) =>
                  setTransmission(event.target.value)
                }
                className={inputClass}
              >

                <option value="">
                  All Transmissions
                </option>

                {transmissions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}

              </select>

            </div>

            {/* MINIMUM YEAR */}

            <div>

              <label
                htmlFor="min-year"
                className="mb-2 block text-xs text-gray-400"
              >
                Minimum Year
              </label>

              <input
                id="min-year"
                type="number"
                min={1886}
                max={new Date().getFullYear() + 1}
                placeholder="Minimum year"
                value={minYear}
                onChange={(event) =>
                  setMinYear(event.target.value)
                }
                className={inputClass}
              />

            </div>

            {/* MAXIMUM YEAR */}

            <div>

              <label
                htmlFor="max-year"
                className="mb-2 block text-xs text-gray-400"
              >
                Maximum Year
              </label>

              <input
                id="max-year"
                type="number"
                min={1886}
                max={new Date().getFullYear() + 1}
                placeholder="Maximum year"
                value={maxYear}
                onChange={(event) =>
                  setMaxYear(event.target.value)
                }
                className={inputClass}
              />

            </div>

          </div>

          {invalidYearRange && (
            <p className="mt-4 text-sm text-red-400">
              Minimum year cannot exceed maximum year.
            </p>
          )}

        </section>

        {/* VEHICLE INVENTORY */}

        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#141416]">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">

            <div>

              <h2 className="text-lg font-semibold">
                Vehicle Inventory
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Showing {filteredVehicles.length} of{" "}
                {vehicles.length} vehicles
              </p>

            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void loadData()}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-[#c6a667] disabled:opacity-50"
            >
              Refresh
            </button>

          </div>

          {loading ? (

            <div className="py-24 text-center">

              <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-[#c6a667]" />

              <p className="text-gray-400">
                Loading vehicles...
              </p>

            </div>

          ) : error && vehicles.length === 0 ? (

            <div className="px-5 py-20 text-center">

              <h3 className="text-xl font-semibold">
                Unable to Load Vehicles
              </h3>

              <button
                type="button"
                onClick={() => void loadData()}
                className={`mt-6 ${goldButtonClass}`}
              >
                Try Again
              </button>

            </div>

          ) : filteredVehicles.length === 0 ? (

            <div className="px-5 py-20 text-center">

              <h3 className="text-xl font-semibold">
                No Vehicles Found
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Add a new vehicle or change your filters.
              </p>

              <Link
                to="/vehicles/add"
                className={`mt-6 inline-block ${goldButtonClass}`}
              >
                + Add Vehicle
              </Link>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1100px] text-left text-sm">

                <thead className="bg-[#101012] text-xs uppercase tracking-wider text-gray-400">

                  <tr>

                    <th className="px-5 py-4">
                      ID
                    </th>

                    <th className="px-5 py-4">
                      Vehicle
                    </th>

                    <th className="px-5 py-4">
                      Registration
                    </th>

                    <th className="px-5 py-4">
                      Year
                    </th>

                    <th className="px-5 py-4">
                      Mileage
                    </th>

                    <th className="px-5 py-4">
                      Fuel
                    </th>

                    <th className="px-5 py-4">
                      Transmission
                    </th>

                    <th className="px-5 py-4">
                      Actions
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredVehicles.map((vehicle) => (

                    <tr
                      key={vehicle.vehicleId}
                      className="border-t border-white/5 hover:bg-white/[0.03]"
                    >

                      <td className="px-5 py-5 text-[#c6a667]">
                        #{vehicle.vehicleId}
                      </td>

                      <td className="px-5 py-5">

                        <p className="font-semibold">
                          {vehicle.make} {vehicle.model}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {vehicle.colour ||
                            "Not specified"}
                        </p>

                      </td>

                      <td className="px-5 py-5">
                        {vehicle.registrationNumber ||
                          "—"}
                      </td>

                      <td className="px-5 py-5">
                        {vehicle.manufactureYear}
                      </td>

                      <td className="px-5 py-5">

                        {typeof vehicle.mileageKm ===
                        "number"
                          ? `${vehicle.mileageKm.toLocaleString()} km`
                          : "—"}

                      </td>

                      <td className="px-5 py-5">
                        {vehicle.fuelType || "—"}
                      </td>

                      <td className="px-5 py-5">
                        {vehicle.transmission || "—"}
                      </td>

                      <td className="px-5 py-5">

                        <div className="flex items-center gap-2">

                          <Link
                            to={`/vehicles/${vehicle.vehicleId}`}
                            className="rounded-md border border-white/15 px-3 py-2 text-xs hover:border-[#c6a667]"
                          >
                            View
                          </Link>

                          <Link
                            to={`/vehicles/edit/${vehicle.vehicleId}`}
                            className="rounded-md border border-[#c6a667]/30 bg-[#c6a667]/10 px-3 py-2 text-xs text-[#c6a667]"
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() =>
                              setDeleteTarget(vehicle)
                            }
                            className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                          >
                            Delete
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

        {/* FOOTER */}

        <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-gray-500">

          <span>
            AUREUM AUCTIONS — Vehicle Management Module
          </span>

          <span>
            MySQL Database Integration
          </span>

        </footer>

      </div>

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#171719] p-7">

            <h2
              id="delete-title"
              className="text-xl font-bold"
            >
              Delete Vehicle?
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-gray-400">

              Are you sure you want to delete{" "}

              <strong className="text-white">
                {deleteTarget.make}{" "}
                {deleteTarget.model}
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
                className="rounded-lg border border-white/15 px-5 py-3 text-sm disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >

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