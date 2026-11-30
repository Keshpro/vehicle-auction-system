import {
  useState,
  type FormEvent,
} from "react";

import {
  ImagePlus,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ImageOff,
  Eye,
  Star,
  RotateCcw,
} from "lucide-react";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface AddVehiclePhotoFormProps {
  vehicleId: number;
  onPhotoAdded?: () => void;
}

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const inputClass =
  "w-full rounded-lg border border-white/10 " +
  "bg-[#0b0b0d] px-4 py-3 text-sm text-white " +
  "outline-none transition placeholder:text-zinc-600 " +
  "focus:border-[#c6a667] disabled:opacity-50";

// ==========================================
// VALIDATE PHOTO URL
// ==========================================

function isValidPhotoUrl(value: string): boolean {
  const trimmedUrl = value.trim();

  if (
    !trimmedUrl ||
    trimmedUrl.length > 500
  ) {
    return false;
  }

  try {
    const url = new URL(trimmedUrl);

    return (
      (
        url.protocol === "http:" ||
        url.protocol === "https:"
      ) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// ==========================================
// ADD VEHICLE PHOTO COMPONENT
// ==========================================

export default function AddVehiclePhotoForm({
  vehicleId,
  onPhotoAdded,
}: AddVehiclePhotoFormProps) {

  // ==========================================
  // STATES
  // ==========================================

  const [photoUrl, setPhotoUrl] =
    useState("");

  const [isCover, setIsCover] =
    useState(false);

  const [displayOrder, setDisplayOrder] =
    useState("0");

  const [loading, setLoading] =
    useState(false);

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  // Image preview states

  const [previewUrl, setPreviewUrl] =
    useState("");

  const [previewLoading, setPreviewLoading] =
    useState(false);

  const [previewError, setPreviewError] =
    useState(false);

  // ==========================================
  // PREVIEW IMAGE
  // ==========================================

  function handlePreview() {
    setError("");
    setSuccess("");

    const trimmedUrl = photoUrl.trim();

    if (!isValidPhotoUrl(trimmedUrl)) {
      setError(
        "Please enter a valid HTTP or HTTPS image URL."
      );

      return;
    }

    setPreviewError(false);
    setPreviewLoading(true);
    setPreviewUrl(trimmedUrl);
  }

  // ==========================================
  // RESET FORM
  // ==========================================

  function resetForm() {
    setPhotoUrl("");
    setIsCover(false);
    setDisplayOrder("0");
    setPreviewUrl("");
    setPreviewLoading(false);
    setPreviewError(false);
    setError("");
    setSuccess("");
  }

  // ==========================================
  // ADD PHOTO TO MYSQL DATABASE
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) {
      return;
    }

    setError("");
    setSuccess("");

    // Validate vehicle ID

    if (
      !Number.isInteger(vehicleId) ||
      vehicleId <= 0 ||
      vehicleId > 2147483647
    ) {
      setError("Invalid vehicle ID.");
      return;
    }

    // Validate URL

    const trimmedUrl = photoUrl.trim();

    if (!isValidPhotoUrl(trimmedUrl)) {
      setError(
        "Enter a valid HTTP/HTTPS image URL with a maximum of 500 characters."
      );

      return;
    }

    // Validate display order

    const order = Number(displayOrder);

    if (
      displayOrder.trim() === "" ||
      !Number.isInteger(order) ||
      order < 0 ||
      order > 2147483647
    ) {
      setError(
        "Display order must be a valid non-negative whole number."
      );

      return;
    }

    // Validate preview status

    if (
      previewUrl === trimmedUrl &&
      previewError
    ) {
      setError(
        "The image could not be loaded. Please use a valid direct image URL."
      );

      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/vehicles/${vehicleId}/photos`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          credentials: "include",

          body: JSON.stringify({
            photoUrl: trimmedUrl,
            isCover,
            displayOrder: order,
          }),
        }
      );

      // ==========================================
      // HANDLE API ERRORS
      // ==========================================

      if (!response.ok) {
        const result = await response
          .json()
          .catch(() => null);

        let message =
          `Failed to add photo (${response.status}).`;

        if (response.status === 400) {
          message =
            "Invalid vehicle photo information.";
        }

        if (response.status === 401) {
          message =
            "Login is required or Demo Mode is disabled.";
        }

        if (response.status === 403) {
          message =
            "You do not have permission to add vehicle photos.";
        }

        if (response.status === 404) {
          message =
            "The selected vehicle could not be found.";
        }

        if (response.status === 409) {
          message =
            "The photo conflicts with an existing record.";
        }

        if (response.status === 500) {
          message =
            "A database error occurred while adding the photo.";
        }

        throw new Error(
          result?.message ||
          result?.title ||
          message
        );
      }

      // ==========================================
      // SUCCESS
      // ==========================================

      resetForm();

      setSuccess(
        "Vehicle photo added successfully."
      );

      // Refresh parent vehicle gallery

      onPhotoAdded?.();

    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add vehicle photo."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (
    <section className="rounded-xl border border-white/10 bg-[#171719] p-7 text-white">

      {/* HEADER */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="rounded-lg bg-[#c6a667]/10 p-3">

            <ImagePlus
              size={24}
              className="text-[#c6a667]"
            />

          </div>

          <div>

            <h2 className="text-xl font-semibold">
              Add Vehicle Photo
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              Vehicle #{vehicleId}
            </p>

          </div>

        </div>

        <button
          type="button"
          disabled={loading}
          onClick={resetForm}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-[#c6a667] disabled:opacity-50"
        >

          <RotateCcw size={15} />

          Reset

        </button>

      </div>

      {/* INFORMATION */}

      <p className="mb-6 text-sm leading-6 text-zinc-400">

        Add a publicly accessible image URL to the
        vehicle gallery. You can assign the image
        as the main cover photo and control its
        display order.

      </p>

      {/* ADD PHOTO FORM */}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >

        {/* PHOTO URL */}

        <div>

          <label
            htmlFor="vehicle-photo-url"
            className="mb-2 block text-sm text-zinc-300"
          >

            Photo URL

            <span className="ml-1 text-[#c6a667]">
              *
            </span>

          </label>

          <div className="flex flex-col gap-3 sm:flex-row">

            <input
              id="vehicle-photo-url"
              type="url"
              required
              maxLength={500}
              disabled={loading}
              value={photoUrl}
              onChange={(event) => {

                setPhotoUrl(event.target.value);

                setPreviewUrl("");

                setPreviewError(false);

                setPreviewLoading(false);

                setError("");

                setSuccess("");

              }}
              placeholder="https://example.com/vehicle.jpg"
              className={inputClass}
            />

            <button
              type="button"
              disabled={
                loading ||
                !photoUrl.trim() ||
                previewLoading ||
                (
                  previewUrl === photoUrl.trim() &&
                  !previewError
                )
              }
              onClick={handlePreview}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#c6a667]/30 bg-[#c6a667]/10 px-5 py-3 text-sm font-medium text-[#c6a667] transition hover:bg-[#c6a667]/20 disabled:opacity-40"
            >

              <Eye size={18} />

              Preview

            </button>

          </div>

          <div className="mt-2 flex justify-between gap-3 text-xs text-zinc-500">

            <span>
              Use a direct HTTP or HTTPS image URL.
            </span>

            <span>
              {photoUrl.length}/500
            </span>

          </div>

        </div>

        {/* IMAGE PREVIEW */}

        {previewUrl && (

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0d]">

            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">

              <p className="text-sm font-medium">
                Image Preview
              </p>

              {previewLoading ? (

                <span className="text-xs text-zinc-500">
                  Loading...
                </span>

              ) : previewError ? (

                <span className="text-xs text-red-400">
                  Image unavailable
                </span>

              ) : (

                <span className="text-xs text-green-400">
                  Preview loaded
                </span>

              )}

            </div>

            <div className="relative min-h-[220px]">

              {previewLoading && (

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">

                  <LoaderCircle
                    size={35}
                    className="animate-spin text-[#c6a667]"
                  />

                  <p className="text-sm text-zinc-500">
                    Loading image preview...
                  </p>

                </div>

              )}

              {previewError ? (

                <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 px-5 text-center">

                  <ImageOff
                    size={48}
                    className="text-zinc-600"
                  />

                  <p className="font-medium text-red-400">
                    Unable to Load Image
                  </p>

                  <p className="text-xs leading-6 text-zinc-500">

                    The URL may be invalid, expired,
                    private or blocked by the image
                    hosting provider.

                  </p>

                </div>

              ) : (

                <img
                  src={previewUrl}
                  alt="Vehicle photo preview"
                  referrerPolicy="no-referrer"
                  onLoad={() => {

                    setPreviewLoading(false);

                    setPreviewError(false);

                  }}
                  onError={() => {

                    setPreviewLoading(false);

                    setPreviewError(true);

                  }}
                  className={`h-[300px] w-full object-contain ${
                    previewLoading
                      ? "opacity-0"
                      : "opacity-100"
                  }`}
                />

              )}

              {!previewLoading &&
                !previewError &&
                isCover && (

                  <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-md bg-[#c6a667] px-3 py-2 text-xs font-bold text-black">

                    <Star size={14} />

                    COVER PHOTO

                  </div>

                )}

            </div>

          </div>

        )}

        {/* DISPLAY ORDER */}

        <div>

          <label
            htmlFor="vehicle-photo-order"
            className="mb-2 block text-sm text-zinc-300"
          >
            Display Order
          </label>

          <input
            id="vehicle-photo-order"
            type="number"
            required
            min={0}
            max={2147483647}
            step={1}
            disabled={loading}
            value={displayOrder}
            onChange={(event) => {

              setDisplayOrder(event.target.value);

              setError("");

            }}
            className={inputClass}
          />

          <p className="mt-2 text-xs text-zinc-500">

            Lower numbers appear first in the
            gallery after the cover photo.

          </p>

        </div>

        {/* COVER PHOTO OPTION */}

        <label
          className={`flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition ${
            isCover
              ? "border-[#c6a667]/40 bg-[#c6a667]/10"
              : "border-white/10 bg-white/5"
          }`}
        >

          <input
            type="checkbox"
            checked={isCover}
            disabled={loading}
            onChange={(event) =>
              setIsCover(event.target.checked)
            }
            className="mt-1 h-4 w-4 accent-[#c6a667]"
          />

          <div className="flex-1">

            <div className="flex items-center gap-2">

              <Star
                size={17}
                className="text-[#c6a667]"
              />

              <span className="text-sm font-medium">
                Set as Cover Photo
              </span>

            </div>

            <p className="mt-2 text-xs leading-6 text-zinc-500">

              This image will become the main photo
              displayed in the vehicle gallery.
              The existing cover photo will be
              replaced as the primary image.

            </p>

          </div>

        </label>

        {/* SUCCESS MESSAGE */}

        {success && (

          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400"
          >

            <CheckCircle2
              size={19}
              className="shrink-0"
            />

            {success}

          </div>

        )}

        {/* ERROR MESSAGE */}

        {error && (

          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
          >

            <AlertCircle
              size={19}
              className="shrink-0"
            />

            {error}

          </div>

        )}

        {/* SUBMIT BUTTON */}

        <button
          type="submit"
          disabled={
            loading ||
            !photoUrl.trim() ||
            previewLoading ||
            previewError
          }
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c6a667] px-5 py-3 font-semibold text-black transition hover:bg-[#e5c785] disabled:cursor-not-allowed disabled:opacity-60"
        >

          {loading ? (

            <LoaderCircle
              size={19}
              className="animate-spin"
            />

          ) : (

            <ImagePlus size={19} />

          )}

          {loading
            ? "Adding Photo..."
            : "Add Vehicle Photo"}

        </button>

      </form>

    </section>
  );
}