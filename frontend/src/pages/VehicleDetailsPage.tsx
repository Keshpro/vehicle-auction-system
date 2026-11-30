import {
  useEffect,
  useState,
  type SyntheticEvent,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Fuel,
  Gauge,
  Settings2,
  Palette,
  Tag,
  CarFront,
  LoaderCircle,
  AlertCircle,
  Hash,
  MapPin,
  UserRound,
  ImageOff,
  Pencil,
  CheckCircle2,
  Trash2,
  Star,
  RefreshCw,
} from "lucide-react";

import AddVehiclePhotoForm from "../components/vehicles/AddVehiclePhotoForm";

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
  colour: string | null;
  mileageKm: number | null;
  fuelType: string | null;
  transmission: string | null;
  description: string | null;
  createdAt: string;
}

interface VehiclePhoto {
  photoId: number;
  vehicleId: number;
  photoUrl: string;
  isCover: boolean;
  displayOrder: number;
}

interface Consignor {
  consignorId: number;
  name: string;
}

interface YardLocation {
  yardLocationId: number;
  locationName: string;
  address: string | null;
}

interface NavigationState {
  success?: string;
}

type DeleteTarget =
  | {
      type: "vehicle";
      id: number;
    }
  | {
      type: "photo";
      id: number;
    };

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
        "This record is linked to another database record.";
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
// IMAGE ERROR HANDLER
// ==========================================

function handleImageError(
  event: SyntheticEvent<HTMLImageElement>
) {
  const image = event.currentTarget;

  if (image.dataset.failed === "true") {
    return;
  }

  image.dataset.failed = "true";

  image.src =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg"
           width="800"
           height="450"
           viewBox="0 0 800 450">

        <rect width="800"
              height="450"
              fill="#171719"/>

        <text x="400"
              y="220"
              text-anchor="middle"
              fill="#c6a667"
              font-size="24"
              font-family="Arial">
          Image Unavailable
        </text>

        <text x="400"
              y="255"
              text-anchor="middle"
              fill="#888888"
              font-size="15"
              font-family="Arial">
          Unable to load vehicle photo
        </text>

      </svg>
    `);
}

// ==========================================
// VEHICLE DETAILS PAGE
// ==========================================

export default function VehicleDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const location = useLocation();

  const navigationState =
    location.state as NavigationState | null;

  // VEHICLE STATES

  const [vehicle, setVehicle] =
    useState<Vehicle | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // RELATED DATABASE RECORDS

  const [consignor, setConsignor] =
    useState<Consignor | null>(null);

  const [yardLocation, setYardLocation] =
    useState<YardLocation | null>(null);

  const [relatedLoading, setRelatedLoading] =
    useState(false);

  // PHOTO STATES

  const [photos, setPhotos] =
    useState<VehiclePhoto[]>([]);

  const [selectedImage, setSelectedImage] =
    useState(0);

  const [photosLoading, setPhotosLoading] =
    useState(true);

  const [photosError, setPhotosError] =
    useState("");

  const [photoRefreshKey, setPhotoRefreshKey] =
    useState(0);

  // MANAGEMENT STATES

  const [actionLoading, setActionLoading] =
    useState(false);

  const [actionError, setActionError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [deleteTarget, setDeleteTarget] =
    useState<DeleteTarget | null>(null);

  // ==========================================
  // LOAD VEHICLE DETAILS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadVehicle() {
      setLoading(true);
      setError("");
      setVehicle(null);
      setActionError("");
      setSuccess("");

      if (
        !id ||
        !/^[1-9]\d*$/.test(id) ||
        Number(id) > 2147483647
      ) {
        setError("Invalid vehicle ID.");
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest<Vehicle>(
          `/api/vehicles/${id}`,
          {
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setVehicle(data);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle details."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadVehicle();

    return () => controller.abort();
  }, [id]);

  // ==========================================
  // LOAD CONSIGNOR & YARD DETAILS
  // ==========================================

  const consignorId =
    vehicle?.consignorId;

  const yardLocationId =
    vehicle?.yardLocationId;

  useEffect(() => {
    const controller = new AbortController();

    setConsignor(null);
    setYardLocation(null);

    if (!consignorId || !yardLocationId) {
      setRelatedLoading(false);

      return () => controller.abort();
    }

    async function loadRelatedRecords() {
      setRelatedLoading(true);

      try {
        const results = await Promise.allSettled([
          apiRequest<Consignor>(
            `/api/consignors/${consignorId}`,
            {
              signal: controller.signal,
            }
          ),

          apiRequest<YardLocation>(
            `/api/yard-locations/${yardLocationId}`,
            {
              signal: controller.signal,
            }
          ),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        if (results[0].status === "fulfilled") {
          setConsignor(results[0].value);
        }

        if (results[1].status === "fulfilled") {
          setYardLocation(results[1].value);
        }
      } finally {
        if (!controller.signal.aborted) {
          setRelatedLoading(false);
        }
      }
    }

    void loadRelatedRecords();

    return () => controller.abort();
  }, [consignorId, yardLocationId]);

  // ==========================================
  // LOAD VEHICLE PHOTOS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setPhotos([]);
    setSelectedImage(0);
    setPhotosError("");

    if (
      !id ||
      !/^[1-9]\d*$/.test(id) ||
      Number(id) > 2147483647
    ) {
      setPhotosLoading(false);

      return () => controller.abort();
    }

    async function loadPhotos() {
      setPhotosLoading(true);

      try {
        const data =
          await apiRequest<VehiclePhoto[]>(
            `/api/vehicles/${id}/photos`,
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid vehicle photo response."
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        const sortedPhotos =
          [...data].sort((a, b) => {
            if (a.isCover !== b.isCover) {
              return a.isCover ? -1 : 1;
            }

            if (
              a.displayOrder !== b.displayOrder
            ) {
              return (
                a.displayOrder -
                b.displayOrder
              );
            }

            return a.photoId - b.photoId;
          });

        setPhotos(sortedPhotos);
        setSelectedImage(0);
      } catch (err: unknown) {
        if (controller.signal.aborted) {
          return;
        }

        setPhotosError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle photos."
        );
      } finally {
        if (!controller.signal.aborted) {
          setPhotosLoading(false);
        }
      }
    }

    void loadPhotos();

    return () => controller.abort();
  }, [id, photoRefreshKey]);

  // ==========================================
  // REFRESH PHOTO GALLERY
  // ==========================================

  function refreshPhotos() {
    setPhotoRefreshKey(
      (previous) => previous + 1
    );
  }

  function handlePhotoAdded() {
    setActionError("");
    setSuccess("Vehicle photo added successfully.");

    refreshPhotos();
  }

  // ==========================================
  // SET COVER PHOTO
  // ==========================================

  async function handleSetCover(
    photoId: number
  ) {
    if (
      !vehicle ||
      actionLoading ||
      photosLoading
    ) {
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/vehicles/${vehicle.vehicleId}/photos/${photoId}/cover`,
        {
          method: "PUT",
        }
      );

      setSuccess(
        "Cover photo updated successfully."
      );

      refreshPhotos();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to update cover photo."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // ==========================================
  // DELETE VEHICLE OR PHOTO
  // ==========================================

  async function confirmDelete() {
    if (
      !vehicle ||
      !deleteTarget ||
      actionLoading
    ) {
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccess("");

    try {
      if (deleteTarget.type === "photo") {
        await apiRequest(
          `/api/vehicles/${vehicle.vehicleId}/photos/${deleteTarget.id}`,
          {
            method: "DELETE",
          }
        );

        setSuccess(
          "Vehicle photo deleted successfully."
        );

        setDeleteTarget(null);

        refreshPhotos();
      } else {
        await apiRequest(
          `/api/vehicles/${vehicle.vehicleId}`,
          {
            method: "DELETE",
          }
        );

        setDeleteTarget(null);

        navigate("/vehicles/manage", {
          replace: true,
          state: {
            success:
              "Vehicle deleted successfully.",
          },
        });
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to delete record."
      );

      setDeleteTarget(null);
    } finally {
      setActionLoading(false);
    }
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b0b0d] text-white">

        <LoaderCircle
          size={42}
          className="animate-spin text-[#c6a667]"
        />

        <p className="text-zinc-400">
          Loading vehicle details...
        </p>

      </main>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error || !vehicle) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0b0d] px-6 text-center text-white">

        <AlertCircle
          size={48}
          className="text-[#c6a667]"
        />

        <h1 className="mt-5 text-3xl font-bold">
          Vehicle Details Unavailable
        </h1>

        <p className="mt-3 max-w-md text-zinc-400">
          {error || "Vehicle not found."}
        </p>

        <Link
          to="/vehicles/manage"
          className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#c6a667] px-6 py-3 font-semibold text-black hover:bg-[#e5c785]"
        >
          <ArrowLeft size={18} />

          Back to Vehicle Management
        </Link>

      </main>
    );
  }

  // ==========================================
  // VEHICLE INFORMATION
  // ==========================================

  const vehicleTitle =
    `${vehicle.make} ${vehicle.model} ${vehicle.manufactureYear}`;

  const currentPhoto =
    photos[selectedImage];

  const coverPhotoCount =
    photos.filter(
      (photo) => photo.isCover
    ).length;

  const createdDate = vehicle.createdAt
    ? new Date(vehicle.createdAt)
    : null;

  // ==========================================
  // VEHICLE SPECIFICATIONS
  // ==========================================

  const specifications = [
    {
      label: "Brand",
      value: vehicle.make,
      icon: CarFront,
    },
    {
      label: "Model",
      value: vehicle.model,
      icon: Tag,
    },
    {
      label: "Manufacture Year",
      value: String(vehicle.manufactureYear),
      icon: CalendarDays,
    },
    {
      label: "Mileage",
      value:
        vehicle.mileageKm == null
          ? "Not specified"
          : `${vehicle.mileageKm.toLocaleString()} km`,
      icon: Gauge,
    },
    {
      label: "Fuel Type",
      value:
        vehicle.fuelType || "Not specified",
      icon: Fuel,
    },
    {
      label: "Transmission",
      value:
        vehicle.transmission || "Not specified",
      icon: Settings2,
    },
    {
      label: "Colour",
      value:
        vehicle.colour || "Not specified",
      icon: Palette,
    },
    {
      label: "Registration Number",
      value:
        vehicle.registrationNumber ||
        "Not specified",
      icon: Hash,
    },
    {
      label: "Chassis Number",
      value: vehicle.chassisNumber,
      icon: Hash,
    },
    {
      label: "Consignor",
      value: relatedLoading
        ? "Loading..."
        : consignor?.name ||
          `Consignor #${vehicle.consignorId}`,
      icon: UserRound,
    },
    {
      label: "Yard Location",
      value: relatedLoading
        ? "Loading..."
        : yardLocation?.locationName ||
          `Yard #${vehicle.yardLocationId}`,
      icon: MapPin,
    },
  ];

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0d] px-6 py-12 text-white">

      <div className="mx-auto max-w-7xl">

        {/* BACK BUTTON */}

        <Link
          to="/vehicles/manage"
          className="mb-8 inline-flex items-center gap-2 text-zinc-400 transition hover:text-[#c6a667]"
        >
          <ArrowLeft size={18} />

          Back to Vehicle Management
        </Link>

        {/* SUCCESS MESSAGE */}

        {(success || navigationState?.success) && (

          <div
            role="status"
            className="mb-8 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400"
          >
            <CheckCircle2
              size={20}
              className="shrink-0"
            />

            {success || navigationState?.success}

          </div>

        )}

        {/* ACTION ERROR */}

        {actionError && (

          <div
            role="alert"
            className="mb-8 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
          >

            <AlertCircle
              size={20}
              className="shrink-0"
            />

            {actionError}

          </div>

        )}

        {/* PAGE HEADER */}

        <header className="mb-10 flex flex-wrap items-center justify-between gap-5">

          <div>

            <p className="text-sm uppercase tracking-[0.3em] text-[#c6a667]">
              Vehicle Management
            </p>

            <h1 className="mt-3 text-4xl font-semibold">
              {vehicleTitle}
            </h1>

            <p className="mt-3 text-zinc-400">
              Vehicle ID: #{vehicle.vehicleId}
            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <Link
              to={`/vehicles/edit/${vehicle.vehicleId}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#c6a667] px-6 py-3 font-semibold text-black transition hover:bg-[#e5c785]"
            >

              <Pencil size={18} />

              Edit Vehicle

            </Link>

            <button
              type="button"
              disabled={actionLoading}
              onClick={() =>
                setDeleteTarget({
                  type: "vehicle",
                  id: vehicle.vehicleId,
                })
              }
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-6 py-3 font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
            >

              <Trash2 size={18} />

              Delete Vehicle

            </button>

          </div>

        </header>

        <div className="grid gap-8 lg:grid-cols-3">

          {/* LEFT CONTENT */}

          <div className="space-y-6 lg:col-span-2">

            {/* PHOTO GALLERY */}

            <section className="space-y-4">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <h2 className="text-xl font-semibold">
                  Vehicle Gallery
                </h2>

                <button
                  type="button"
                  disabled={
                    photosLoading ||
                    actionLoading
                  }
                  onClick={refreshPhotos}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-400 hover:text-[#c6a667] disabled:opacity-50"
                >

                  <RefreshCw
                    size={16}
                    className={
                      photosLoading
                        ? "animate-spin"
                        : ""
                    }
                  />

                  Refresh

                </button>

              </div>

              {photosLoading ? (

                <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#171719]">

                  <LoaderCircle
                    size={38}
                    className="animate-spin text-[#c6a667]"
                  />

                  <p className="mt-4 text-sm text-zinc-400">
                    Loading vehicle photos...
                  </p>

                </div>

              ) : currentPhoto ? (

                <>

                  {/* MAIN PHOTO */}

                  <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#171719]">

                    <img
                      key={`${currentPhoto.photoId}-${currentPhoto.photoUrl}-${photoRefreshKey}`}
                      src={currentPhoto.photoUrl}
                      alt={vehicleTitle}
                      onError={handleImageError}
                      className="h-[420px] w-full object-cover"
                    />

                    {currentPhoto.isCover && (

                      <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-md bg-[#c6a667] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black">

                        <Star size={14} />

                        Cover Photo

                      </span>

                    )}

                    <div className="absolute bottom-5 right-5 rounded-md bg-black/70 px-4 py-2 text-sm">

                      {selectedImage + 1}
                      {" / "}
                      {photos.length}

                    </div>

                  </div>

                  {/* PHOTO MANAGEMENT BUTTONS */}

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171719] p-4">

                    <div>

                      <p className="text-sm font-medium">
                        Selected Photo
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">

                        Photo #{currentPhoto.photoId}
                        {" · "}
                        Display order: {currentPhoto.displayOrder}

                      </p>

                    </div>

                    <div className="flex flex-wrap gap-2">

                      <button
                        type="button"
                        disabled={
                          currentPhoto.isCover ||
                          actionLoading
                        }
                        onClick={() =>
                          void handleSetCover(
                            currentPhoto.photoId
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg border border-[#c6a667]/30 bg-[#c6a667]/10 px-4 py-2 text-sm text-[#c6a667] hover:bg-[#c6a667]/20 disabled:opacity-40"
                      >

                        <Star size={16} />

                        {currentPhoto.isCover
                          ? "Current Cover"
                          : "Set as Cover"}

                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() =>
                          setDeleteTarget({
                            type: "photo",
                            id: currentPhoto.photoId,
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                      >

                        <Trash2 size={16} />

                        Delete Photo

                      </button>

                    </div>

                  </div>

                  {/* PHOTO THUMBNAILS */}

                  <div className="flex gap-4 overflow-x-auto pb-2">

                    {photos.map((photo, index) => (

                      <button
                        key={photo.photoId}
                        type="button"
                        disabled={actionLoading}
                        aria-label={`View photo ${index + 1}`}
                        onClick={() =>
                          setSelectedImage(index)
                        }
                        className={`relative shrink-0 overflow-hidden rounded-lg border-2 transition ${
                          selectedImage === index
                            ? "border-[#c6a667]"
                            : "border-white/10 hover:border-white/30"
                        }`}
                      >

                        <img
                          key={`${photo.photoId}-${photo.photoUrl}-${photoRefreshKey}`}
                          src={photo.photoUrl}
                          alt={`${vehicleTitle} photo ${index + 1}`}
                          onError={handleImageError}
                          className="h-24 w-32 object-cover"
                        />

                        {photo.isCover && (

                          <span className="absolute right-2 top-2 rounded-full bg-[#c6a667] p-1 text-black">

                            <Star size={12} />

                          </span>

                        )}

                      </button>

                    ))}

                  </div>

                </>

              ) : (

                <div className="flex h-[360px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#171719] px-5 text-center">

                  <ImageOff
                    size={64}
                    className="text-[#c6a667]/60"
                  />

                  <h3 className="mt-5 text-lg font-semibold">

                    {photosError
                      ? "Unable to Load Photos"
                      : "No Vehicle Photos Available"}

                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">

                    {photosError
                      ? photosError
                      : "Photos have not been added for this vehicle yet."}

                  </p>

                </div>

              )}

            </section>

            {/* ADD VEHICLE PHOTO FORM */}

            <AddVehiclePhotoForm
              key={vehicle.vehicleId}
              vehicleId={vehicle.vehicleId}
              onPhotoAdded={handlePhotoAdded}
            />

            {/* VEHICLE SPECIFICATIONS */}

            <section className="rounded-xl border border-white/10 bg-[#171719] p-7">

              <h2 className="mb-6 text-2xl font-semibold">
                Vehicle Specifications
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">

                {specifications.map((item) => {
                  const Icon = item.icon;

                  return (

                    <div
                      key={item.label}
                      className="flex items-center gap-4 rounded-lg bg-white/5 p-4"
                    >

                      <Icon
                        size={22}
                        className="shrink-0 text-[#c6a667]"
                      />

                      <div className="min-w-0">

                        <p className="text-sm text-zinc-400">
                          {item.label}
                        </p>

                        <p className="mt-1 break-words font-medium">
                          {item.value}
                        </p>

                      </div>

                    </div>

                  );
                })}

              </div>

            </section>

            {/* VEHICLE DESCRIPTION */}

            <section className="rounded-xl border border-white/10 bg-[#171719] p-7">

              <h2 className="mb-4 text-2xl font-semibold">
                Description
              </h2>

              <p className="whitespace-pre-wrap break-words leading-8 text-zinc-400">

                {vehicle.description ||
                  "No vehicle description available."}

              </p>

            </section>

          </div>

          {/* RIGHT SIDEBAR */}

          <aside className="space-y-6">

            {/* VEHICLE RECORD INFORMATION */}

            <div className="rounded-xl border border-[#c6a667]/30 bg-[#171719] p-7">

              <p className="text-sm uppercase tracking-wider text-zinc-400">
                Vehicle Information
              </p>

              <p className="mt-3 text-3xl font-bold text-[#c6a667]">
                #{vehicle.vehicleId}
              </p>

              <div className="my-7 border-t border-white/10" />

              <p className="text-sm text-zinc-400">
                Registration Number
              </p>

              <p className="mt-2 font-semibold">

                {vehicle.registrationNumber ||
                  "Not specified"}

              </p>

              <div className="my-6 border-t border-white/10" />

              <p className="text-sm text-zinc-400">
                Record Created
              </p>

              <p className="mt-2 font-semibold">

                {createdDate &&
                !Number.isNaN(
                  createdDate.getTime()
                )
                  ? createdDate.toLocaleDateString()
                  : "Not available"}

              </p>

              <div className="my-6 border-t border-white/10" />

              <p className="text-sm text-zinc-400">
                Total Vehicle Photos
              </p>

              <p className="mt-2 text-2xl font-bold text-[#c6a667]">

                {photosLoading || photosError
                  ? "—"
                  : photos.length}

              </p>

              <div className="mt-4 rounded-lg bg-white/5 p-3 text-sm">

                {photosLoading || photosError ? (

                  <span className="text-zinc-400">
                    Cover photo status unavailable
                  </span>

                ) : coverPhotoCount === 1 ? (

                  <span className="text-green-400">
                    Cover photo assigned
                  </span>

                ) : coverPhotoCount > 1 ? (

                  <span className="text-yellow-400">
                    Multiple cover photos assigned
                  </span>

                ) : (

                  <span className="text-yellow-400">
                    Cover photo not assigned
                  </span>

                )}

              </div>

              <Link
                to={`/vehicles/edit/${vehicle.vehicleId}`}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-[#c6a667] px-5 py-3 font-semibold text-black hover:bg-[#e5c785]"
              >

                <Pencil size={18} />

                Edit Vehicle

              </Link>

              <Link
                to="/vehicles/manage"
                className="mt-3 flex w-full items-center justify-center rounded-lg border border-white/20 px-5 py-3 font-semibold hover:bg-white/10"
              >
                All Vehicles
              </Link>

            </div>

            {/* CONSIGNOR INFORMATION */}

            <div className="rounded-xl border border-white/10 bg-[#171719] p-6">

              <div className="mb-5 flex items-center gap-3">

                <UserRound
                  size={22}
                  className="text-[#c6a667]"
                />

                <h2 className="text-lg font-semibold">
                  Consignor Information
                </h2>

              </div>

              {relatedLoading ? (

                <p className="text-sm text-zinc-400">
                  Loading consignor...
                </p>

              ) : consignor ? (

                <>

                  <p className="font-semibold">
                    {consignor.name}
                  </p>

                  <p className="mt-2 text-sm text-zinc-400">
                    Consignor ID: #{consignor.consignorId}
                  </p>

                </>

              ) : (

                <p className="text-sm text-zinc-400">
                  Consignor #{vehicle.consignorId}
                  {" — "}
                  Additional details unavailable.
                </p>

              )}

            </div>

            {/* YARD LOCATION INFORMATION */}

            <div className="rounded-xl border border-white/10 bg-[#171719] p-6">

              <div className="mb-5 flex items-center gap-3">

                <MapPin
                  size={22}
                  className="text-[#c6a667]"
                />

                <h2 className="text-lg font-semibold">
                  Yard Location
                </h2>

              </div>

              {relatedLoading ? (

                <p className="text-sm text-zinc-400">
                  Loading yard location...
                </p>

              ) : yardLocation ? (

                <>

                  <p className="font-semibold">
                    {yardLocation.locationName}
                  </p>

                  <p className="mt-2 text-sm text-zinc-400">
                    Yard ID: #{yardLocation.yardLocationId}
                  </p>

                  {yardLocation.address && (

                    <p className="mt-3 break-words text-sm leading-6 text-zinc-400">
                      {yardLocation.address}
                    </p>

                  )}

                </>

              ) : (

                <p className="text-sm text-zinc-400">
                  Yard #{vehicle.yardLocationId}
                  {" — "}
                  Additional details unavailable.
                </p>

              )}

            </div>

            {/* DATABASE INFORMATION */}

            <div className="rounded-xl border border-white/10 bg-[#171719] p-6">

              <p className="text-xs uppercase tracking-wider text-[#c6a667]">
                Database Integration
              </p>

              <p className="mt-3 text-sm leading-6 text-zinc-400">
                Vehicle records, images, consignor
                information and yard locations are
                retrieved from the Vehicle Auction API.
              </p>

            </div>

          </aside>

        </div>

      </div>

      {/* DELETE CONFIRMATION MODAL */}

      {deleteTarget && (

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
        >

          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#171719] p-7">

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10">

              <Trash2
                size={28}
                className="text-red-400"
              />

            </div>

            <h2
              id="delete-dialog-title"
              className="text-xl font-bold"
            >

              {deleteTarget.type === "vehicle"
                ? "Delete Vehicle?"
                : "Delete Vehicle Photo?"}

            </h2>

            <p className="mt-4 text-sm leading-7 text-zinc-400">

              {deleteTarget.type === "vehicle"
                ? `Are you sure you want to delete ${vehicleTitle}? Vehicle photos may also be removed. Vehicles linked to auctions cannot be deleted.`
                : "Are you sure you want to delete this vehicle photo?"}

              {" "}

              This action cannot be undone.

            </p>

            {deleteTarget.type === "photo" &&
              photos.find(
                (photo) =>
                  photo.photoId === deleteTarget.id
              )?.isCover && (

                <div className="mt-4 rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-3 text-sm text-yellow-400">

                  This is the current cover photo.
                  You may need to assign another cover
                  after deletion.

                </div>

              )}

            <div className="mt-7 flex justify-end gap-3">

              <button
                type="button"
                disabled={actionLoading}
                onClick={() =>
                  setDeleteTarget(null)
                }
                className="rounded-lg border border-white/15 px-5 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() =>
                  void confirmDelete()
                }
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >

                {actionLoading && (

                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />

                )}

                {actionLoading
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