import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  Radio,
  RefreshCw,
  CarFront,
  Gavel,
  Clock3,
  CalendarDays,
  Fuel,
  Gauge,
  Settings2,
  AlertCircle,
  LoaderCircle,
  ImageOff,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 5000;

// ==========================================
// INTERFACES
// ==========================================

interface Auction {
  auctionId: number;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  status: string;
}

interface AuctionLot {
  lotId: number;
  lotNumber: number;
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  startingPrice: number;
  minimumIncrement: number;
  biddingStartsAt: string;
  biddingEndsAt: string;
  status: string;
}

interface AuctionDetails {
  auction: Auction;
  lots: AuctionLot[];
}

interface Vehicle {
  vehicleId: number;
  make: string;
  model: string;
  manufactureYear: number;
  colour: string | null;
  mileageKm: number | null;
  fuelType: string | null;
  transmission: string | null;
  description: string | null;
  registrationNumber: string | null;
}

interface VehiclePhoto {
  photoId: number;
  vehicleId: number;
  photoUrl: string;
  isCover: boolean;
  displayOrder: number;
}

interface Bid {
  bidId: number;
  lotId: number;
  amount: number;
  placedAt: string;
}

interface UserSession {
  userId: string;
  fullName: string;
  role: string;
}

type AuctionTab = "queue" | "bids";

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
    const data = await response
      .json()
      .catch(() => null);

    let message =
      `Request failed (${response.status}).`;

    if (response.status === 401) {
      message = "Please log in to continue.";
    }

    if (response.status === 403) {
      message =
        "You do not have permission for this operation.";
    }

    if (response.status === 409) {
      message =
        "The auction or bid has changed. Please refresh.";
    }

    throw new Error(
      data?.message ||
      data?.title ||
      message
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// ==========================================
// FORMAT HELPERS
// ==========================================

function formatAmount(amount: number) {
  return amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
}

function formatCountdown(seconds: number) {
  const remaining = Math.max(
    0,
    Math.floor(seconds)
  );

  const hours = Math.floor(remaining / 3600);

  const minutes = Math.floor(
    (remaining % 3600) / 60
  );

  const secs = remaining % 60;

  return [
    hours,
    minutes,
    secs,
  ]
    .map((value) =>
      String(value).padStart(2, "0")
    )
    .join(":");
}

function normalizeStatus(status: string) {
  return status.trim().toLowerCase();
}

function isVisibleAuction(auction: Auction) {
  return ![
    "draft",
    "cancelled",
    "canceled",
  ].includes(normalizeStatus(auction.status));
}

function getLotState(
  lot: AuctionLot,
  now: number
): string {
  const status = normalizeStatus(lot.status);

  if (
    [
      "withdrawn",
      "cancelled",
      "canceled",
      "closed",
      "sold",
      "unsold",
    ].includes(status)
  ) {
    return lot.status;
  }

  const starts = new Date(
    lot.biddingStartsAt
  ).getTime();

  const ends = new Date(
    lot.biddingEndsAt
  ).getTime();

  if (
    !Number.isFinite(starts) ||
    !Number.isFinite(ends)
  ) {
    return "Unavailable";
  }

  if (now >= ends) {
    return "Ended";
  }

  if (now < starts) {
    return "Upcoming";
  }

  return status === "open"
    ? "Live"
    : lot.status;
}

// ==========================================
// MAIN LIVE AUCTION PAGE
// ==========================================

export default function LiveAuctionPage() {
  const params = useParams();

  const routeAuctionId =
    Number(params.auctionId ?? params.id ?? 0);

  // Auction states

  const [auctions, setAuctions] =
    useState<Auction[]>([]);

  const [selectedAuctionId, setSelectedAuctionId] =
    useState<number | null>(
      routeAuctionId > 0
        ? routeAuctionId
        : null
    );

  const [auctionDetails, setAuctionDetails] =
    useState<AuctionDetails | null>(null);

  const [selectedLotId, setSelectedLotId] =
    useState<number | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [detailsLoading, setDetailsLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [detailsError, setDetailsError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  // Session states

  const [session, setSession] =
    useState<UserSession | null>(null);

  const [sessionLoading, setSessionLoading] =
    useState(true);

  // Vehicle information

  const [vehicle, setVehicle] =
    useState<Vehicle | null>(null);

  const [vehicleLoading, setVehicleLoading] =
    useState(false);

  const [vehicleError, setVehicleError] =
    useState("");

  // Photo gallery

  const [photos, setPhotos] =
    useState<VehiclePhoto[]>([]);

  const [selectedPhoto, setSelectedPhoto] =
    useState(0);

  const [photoLoading, setPhotoLoading] =
    useState(false);

  const [imageError, setImageError] =
    useState(false);

  // Bidding states

  const [bids, setBids] =
    useState<Bid[]>([]);

  const [bidsLoading, setBidsLoading] =
    useState(false);

  const [bidHistoryError, setBidHistoryError] =
    useState("");

  const [bidAmount, setBidAmount] =
    useState("");

  const [placingBid, setPlacingBid] =
    useState(false);

  const [bidError, setBidError] =
    useState("");

  const [bidSuccess, setBidSuccess] =
    useState("");

  const [bidRefreshKey, setBidRefreshKey] =
    useState(0);

  // Interface states

  const [activeTab, setActiveTab] =
    useState<AuctionTab>("queue");

  const [now, setNow] =
    useState(Date.now());

  // ==========================================
  // REAL COUNTDOWN CLOCK
  // ==========================================

  useEffect(() => {
    const interval = window.setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () =>
      window.clearInterval(interval);
  }, []);

  // ==========================================
  // LOAD LOGGED-IN USER SESSION
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadSession() {
      setSessionLoading(true);

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/auth/session`,
          {
            credentials: "include",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          if (!controller.signal.aborted) {
            setSession(null);
          }

          return;
        }

        const data: UserSession =
          await response.json();

        if (!controller.signal.aborted) {
          setSession(data);
        }

      } catch {
        if (!controller.signal.aborted) {
          setSession(null);
        }

      } finally {
        if (!controller.signal.aborted) {
          setSessionLoading(false);
        }
      }
    }

    void loadSession();

    return () => controller.abort();

  }, [reloadKey]);

  const isBidder =
    session?.role?.toLowerCase() === "bidder";

  // ==========================================
  // LOAD REAL AUCTIONS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAuctions() {
      setLoading(true);
      setError("");

      try {
        const data =
          await apiRequest<Auction[]>(
            "/api/auctions",
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid auction API response."
          );
        }

        const visibleAuctions =
          data.filter(isVisibleAuction);

        if (controller.signal.aborted) return;

        setAuctions(visibleAuctions);

        setSelectedAuctionId((previous) => {
          if (
            previous &&
            visibleAuctions.some(
              (item) =>
                item.auctionId === previous
            )
          ) {
            return previous;
          }

          const currentTime = Date.now();

          const liveAuction =
            visibleAuctions.find(
              (item) =>
                new Date(item.startsAt).getTime() <=
                  currentTime &&
                new Date(item.endsAt).getTime() >
                  currentTime &&
                ![
                  "closed",
                  "completed",
                  "ended",
                ].includes(
                  normalizeStatus(item.status)
                )
            );

          const upcomingAuction =
            visibleAuctions.find(
              (item) =>
                new Date(item.startsAt).getTime() >
                currentTime
            );

          return (
            liveAuction?.auctionId ??
            upcomingAuction?.auctionId ??
            visibleAuctions[0]?.auctionId ??
            null
          );
        });

      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setAuctions([]);
        setSelectedAuctionId(null);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load auctions."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAuctions();

    return () => controller.abort();

  }, [reloadKey]);

  // ==========================================
  // LOAD AUCTION DETAILS AND VEHICLE LOTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    let fetching = false;

    setAuctionDetails(null);
    setSelectedLotId(null);
    setDetailsError("");

    if (!selectedAuctionId) {
      setDetailsLoading(false);

      return () => controller.abort();
    }

    setDetailsLoading(true);

    async function loadDetails() {
      if (fetching) return;

      fetching = true;

      try {
        const data =
          await apiRequest<AuctionDetails>(
            `/api/auctions/${selectedAuctionId}`,
            {
              signal: controller.signal,
            }
          );

        if (
          !data.auction ||
          !Array.isArray(data.lots)
        ) {
          throw new Error(
            "Invalid auction details response."
          );
        }

        if (controller.signal.aborted) return;

        if (!isVisibleAuction(data.auction)) {
          setAuctionDetails(null);
          setSelectedLotId(null);

          throw new Error(
            "This auction is not available."
          );
        }

        const sortedLots =
          [...data.lots].sort(
            (a, b) =>
              a.lotNumber - b.lotNumber
          );

        setAuctionDetails({
          ...data,
          lots: sortedLots,
        });

        setDetailsError("");

        setSelectedLotId((previous) => {
          if (
            previous &&
            sortedLots.some(
              (lot) =>
                lot.lotId === previous
            )
          ) {
            return previous;
          }

          const currentLot =
            sortedLots.find(
              (lot) =>
                getLotState(
                  lot,
                  Date.now()
                ) === "Live"
            );

          const upcomingLot =
            sortedLots.find(
              (lot) =>
                getLotState(
                  lot,
                  Date.now()
                ) === "Upcoming"
            );

          return (
            currentLot?.lotId ??
            upcomingLot?.lotId ??
            sortedLots[0]?.lotId ??
            null
          );
        });

      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setDetailsError(
          err instanceof Error
            ? err.message
            : "Unable to load auction details."
        );

      } finally {
        fetching = false;

        if (!controller.signal.aborted) {
          setDetailsLoading(false);
        }
      }
    }

    void loadDetails();

    const interval = window.setInterval(
      () => void loadDetails(),
      REFRESH_INTERVAL
    );

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };

  }, [selectedAuctionId, reloadKey]);

  // ==========================================
  // CURRENT AUCTION AND LOT
  // ==========================================

  const currentAuction =
    auctionDetails?.auction ?? null;

  const lots =
    auctionDetails?.lots ?? [];

  const activeLot =
    lots.find(
      (lot) =>
        lot.lotId === selectedLotId
    ) ?? null;

  const activeVehicleId =
    activeLot?.vehicleId;

  const activeLotId =
    activeLot?.lotId;

  const lotState = activeLot
    ? getLotState(activeLot, now)
    : "Unavailable";

  const auctionStatus =
    currentAuction
      ? normalizeStatus(
          currentAuction.status
        )
      : "";

  const auctionIsActive =
    currentAuction !== null &&
    ![
      "draft",
      "cancelled",
      "canceled",
      "closed",
      "completed",
      "ended",
    ].includes(auctionStatus) &&
    now >=
      new Date(
        currentAuction.startsAt
      ).getTime() &&
    now <
      new Date(
        currentAuction.endsAt
      ).getTime();

  const isLive =
    lotState === "Live" &&
    auctionIsActive;

  const seconds = activeLot
    ? Math.max(
        0,
        Math.ceil(
          (
            new Date(
              lotState === "Upcoming"
                ? activeLot.biddingStartsAt
                : activeLot.biddingEndsAt
            ).getTime() - now
          ) / 1000
        )
      )
    : 0;

  const duration = activeLot
    ? Math.max(
        1,
        (
          new Date(
            activeLot.biddingEndsAt
          ).getTime() -
          new Date(
            activeLot.biddingStartsAt
          ).getTime()
        ) / 1000
      )
    : 1;

  const remainingPercentage =
    Math.min(
      100,
      Math.max(
        0,
        (seconds / duration) * 100
      )
    );

  // ==========================================
  // LOAD REAL VEHICLE DETAILS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setVehicle(null);
    setVehicleError("");

    if (!activeVehicleId) {
      setVehicleLoading(false);

      return () => controller.abort();
    }

    setVehicleLoading(true);

    async function loadVehicle() {
      try {
        const data =
          await apiRequest<Vehicle>(
            `/api/vehicles/${activeVehicleId}`,
            {
              signal: controller.signal,
            }
          );

        if (!controller.signal.aborted) {
          setVehicle(data);
        }

      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setVehicleError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle details."
        );

      } finally {
        if (!controller.signal.aborted) {
          setVehicleLoading(false);
        }
      }
    }

    void loadVehicle();

    return () => controller.abort();

  }, [activeVehicleId, reloadKey]);

  // ==========================================
  // LOAD REAL VEHICLE PHOTOS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setPhotos([]);
    setSelectedPhoto(0);
    setImageError(false);

    if (!activeVehicleId) {
      setPhotoLoading(false);

      return () => controller.abort();
    }

    setPhotoLoading(true);

    async function loadPhotos() {
      try {
        const data =
          await apiRequest<VehiclePhoto[]>(
            `/api/vehicles/${activeVehicleId}/photos`,
            {
              signal: controller.signal,
            }
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid photo response."
          );
        }

        const sortedPhotos =
          [...data].sort(
            (a, b) =>
              Number(b.isCover) -
                Number(a.isCover) ||
              a.displayOrder -
                b.displayOrder ||
              a.photoId -
                b.photoId
          );

        if (!controller.signal.aborted) {
          setPhotos(sortedPhotos);
        }

      } catch {
        if (!controller.signal.aborted) {
          setImageError(true);
        }

      } finally {
        if (!controller.signal.aborted) {
          setPhotoLoading(false);
        }
      }
    }

    void loadPhotos();

    return () => controller.abort();

  }, [activeVehicleId, reloadKey]);

  // ==========================================
  // LOAD DATABASE BID HISTORY
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    let fetching = false;

    setBids([]);
    setBidHistoryError("");

    if (
      !activeLotId ||
      !isBidder
    ) {
      setBidsLoading(false);

      return () => controller.abort();
    }

    setBidsLoading(true);

    async function loadBids() {
      if (fetching) return;

      fetching = true;

      try {
        const data =
          await apiRequest<Bid[]>(
            `/api/lots/${activeLotId}/bids`,
            {
              signal: controller.signal,
            }
          );

        if (
          !Array.isArray(data) ||
          data.some(
            (bid) =>
              typeof bid.amount !== "number"
          )
        ) {
          throw new Error(
            "Invalid bid history response."
          );
        }

        if (!controller.signal.aborted) {
          setBids(data);
          setBidHistoryError("");
        }

      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setBidHistoryError(
          err instanceof Error
            ? err.message
            : "Unable to load bid history."
        );

      } finally {
        fetching = false;

        if (!controller.signal.aborted) {
          setBidsLoading(false);
        }
      }
    }

    void loadBids();

    const interval = window.setInterval(
      () => void loadBids(),
      REFRESH_INTERVAL
    );

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };

  }, [
    activeLotId,
    isBidder,
    bidRefreshKey,
    reloadKey,
  ]);

  // Reset bidding form when changing lots.

  useEffect(() => {
    setBidAmount("");
    setBidError("");
    setBidSuccess("");
  }, [activeLotId]);

  // ==========================================
  // CURRENT HIGHEST BID
  // ==========================================

  const highestBid =
    bids.length > 0
      ? Math.max(
          ...bids.map(
            (bid) => bid.amount
          )
        )
      : null;

  const minimumBid = activeLot
    ? highestBid === null
      ? activeLot.startingPrice
      : highestBid +
        activeLot.minimumIncrement
    : 0;

  const canBid =
    isBidder &&
    isLive &&
    seconds > 0 &&
    !bidsLoading &&
    !bidHistoryError &&
    !detailsError &&
    !placingBid;

  // ==========================================
  // PLACE REAL DATABASE BID
  // ==========================================

  async function placeBid(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!activeLot || !canBid) return;

    setBidError("");
    setBidSuccess("");

    const amount = Number(bidAmount);

    if (
      !bidAmount.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setBidError(
        "Enter a valid bid amount."
      );

      return;
    }

    if (amount < minimumBid) {
      setBidError(
        `Minimum bid amount is ${formatAmount(minimumBid)}.`
      );

      return;
    }

    setPlacingBid(true);

    try {
      await apiRequest(
        `/api/lots/${activeLot.lotId}/bids`,
        {
          method: "POST",

          body: JSON.stringify({
            amount,
            requestId: crypto.randomUUID(),
          }),
        }
      );

      setBidSuccess(
        "Your bid has been placed successfully."
      );

      setBidAmount("");

      setBidRefreshKey(
        (previous) => previous + 1
      );

    } catch (err: unknown) {
      setBidError(
        err instanceof Error
          ? err.message
          : "Unable to place bid."
      );

      setBidRefreshKey(
        (previous) => previous + 1
      );

    } finally {
      setPlacingBid(false);
    }
  }

  // ==========================================
  // CURRENT IMAGE
  // ==========================================

  const currentPhoto =
    photos[selectedPhoto];

  const liveLotsCount =
    lots.filter(
      (lot) =>
        getLotState(lot, now) === "Live"
    ).length;

  const upcomingLotsCount =
    lots.filter(
      (lot) =>
        getLotState(lot, now) === "Upcoming"
    ).length;

  const vehicleName = activeLot
    ? `${activeLot.make} ${activeLot.model}`
    : "";

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-900">

      {/* AUCTION HEADER */}

      <div className="mx-auto max-w-[1600px] px-4 pt-5">

        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 px-5 py-4 text-white">

          <div className="flex flex-wrap items-center gap-4">

            <Link
              to="/auctions"
              className="flex items-center gap-2 text-sm font-semibold hover:text-red-400"
            >

              <ArrowLeft size={18} />

              Back to Auctions

            </Link>

            <span className="hidden h-6 w-px bg-white/20 sm:block" />

            <span
              className={`flex items-center gap-2 rounded px-3 py-1 text-sm font-bold ${
                isLive
                  ? "bg-red-600"
                  : "bg-slate-700"
              }`}
            >

              <Radio size={15} />

              {isLive
                ? "LIVE"
                : lotState.toUpperCase()}

            </span>

            <h1 className="text-sm font-black uppercase md:text-lg">

              {currentAuction?.title ||
                "Vehicle Auctions"}

            </h1>

          </div>

          <button
            type="button"
            disabled={loading || placingBid}
            onClick={() =>
              setReloadKey(
                (previous) => previous + 1
              )
            }
            className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm hover:bg-white/20 disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh

          </button>

        </header>

      </div>

      {/* LOADING */}

      {loading ? (

        <div className="flex min-h-[450px] flex-col items-center justify-center gap-4">

          <LoaderCircle
            size={42}
            className="animate-spin text-red-600"
          />

          <p className="text-sm text-slate-500">
            Loading database auctions...
          </p>

        </div>

      ) : error ? (

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">

          <AlertCircle
            size={45}
            className="mx-auto text-red-600"
          />

          <h2 className="mt-5 text-xl font-bold">

            Unable to Load Auctions

          </h2>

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

      ) : auctions.length === 0 ? (

        /* NO AUCTIONS */

        <div className="mx-auto max-w-4xl px-5 py-24 text-center">

          <Gavel
            size={65}
            className="mx-auto text-slate-300"
          />

          <h2 className="mt-6 text-3xl font-black">

            No Published Auctions

          </h2>

          <p className="mt-3 leading-7 text-slate-500">

            There are currently no published
            auctions available in the database.
            Vehicles must be assigned to an
            auction before they appear here.

          </p>

          <Link
            to="/vehicles/manage"
            className="mt-7 inline-flex rounded-lg bg-red-600 px-6 py-3 font-bold text-white"
          >

            Browse Vehicle Inventory

          </Link>

        </div>

      ) : (

        /* MAIN DASHBOARD */

        <div className="mx-auto grid max-w-[1600px] gap-5 px-4 py-5 lg:grid-cols-[230px_minmax(0,1fr)]">

          {/* LEFT SIDEBAR */}

          <aside className="space-y-5">

            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

              <h2 className="mb-4 flex items-center gap-2 font-black">

                <Gavel
                  size={19}
                  className="text-red-600"
                />

                Auction Events

              </h2>

              <div className="space-y-3">

                {auctions.map((auction) => (

                  <button
                    key={auction.auctionId}
                    type="button"
                    disabled={placingBid}
                    onClick={() =>
                      setSelectedAuctionId(
                        auction.auctionId
                      )
                    }
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      selectedAuctionId ===
                      auction.auctionId
                        ? "border-red-500 bg-red-50"
                        : "border-slate-200 hover:border-red-300"
                    }`}
                  >

                    <p className="text-xs font-bold text-red-600">

                      Auction #{auction.auctionId}

                    </p>

                    <p className="mt-2 text-sm font-bold">

                      {auction.title}

                    </p>

                    <p className="mt-2 text-xs text-slate-500">

                      {auction.status}

                    </p>

                    <p className="mt-2 text-[11px] text-slate-400">

                      {formatDate(
                        auction.startsAt
                      )}

                    </p>

                  </button>

                ))}

              </div>

            </section>

            {/* AUCTION STATISTICS */}

            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

              <h2 className="mb-5 font-black">

                Auction Statistics

              </h2>

              <div className="space-y-4">

                <SidebarStat
                  label="Total Lots"
                  value={lots.length}
                />

                <SidebarStat
                  label="Open Lots"
                  value={liveLotsCount}
                />

                <SidebarStat
                  label="Upcoming Lots"
                  value={upcomingLotsCount}
                />

              </div>

            </section>

          </aside>

          {/* MAIN CONTENT */}

          <main className="min-w-0 space-y-5">

            {detailsError && (

              <Message
                message={detailsError}
                type="error"
              />

            )}

            {detailsLoading ? (

              <div className="flex min-h-[350px] flex-col items-center justify-center rounded-xl bg-white">

                <LoaderCircle
                  size={35}
                  className="animate-spin text-red-600"
                />

                <p className="mt-4 text-sm text-slate-500">

                  Loading auction lots...

                </p>

              </div>

            ) : !activeLot ? (

              <div className="rounded-xl border border-slate-200 bg-white p-16 text-center">

                <CarFront
                  size={55}
                  className="mx-auto text-slate-300"
                />

                <h2 className="mt-5 text-2xl font-black">

                  No Vehicles Assigned

                </h2>

                <p className="mt-3 text-slate-500">

                  No vehicle lots are registered
                  for this auction.

                </p>

              </div>

            ) : (

              <>

                {/* VEHICLE / BIDDING GRID */}

                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_320px]">

                  {/* VEHICLE GALLERY */}

                  <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">

                    <div className="relative flex h-[310px] items-center justify-center overflow-hidden rounded-lg bg-slate-100">

                      {photoLoading ? (

                        <LoaderCircle
                          size={35}
                          className="animate-spin text-red-500"
                        />

                      ) : currentPhoto &&
                        !imageError ? (

                        <img
                          key={currentPhoto.photoId}
                          src={currentPhoto.photoUrl}
                          alt={vehicleName}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageError(true)
                          }
                          className="h-full w-full object-cover"
                        />

                      ) : (

                        <div className="flex flex-col items-center gap-3 text-slate-400">

                          <ImageOff size={50} />

                          <span className="text-xs">

                            {imageError
                              ? "Image unavailable"
                              : "No vehicle photos registered"}

                          </span>

                        </div>

                      )}

                      <span className="absolute left-3 top-3 rounded-md bg-red-600 px-3 py-2 text-xs font-black text-white">

                        LOT #{activeLot.lotNumber}

                      </span>

                    </div>

                    {/* THUMBNAILS */}

                    <div className="mt-3 flex gap-2 overflow-x-auto">

                      {photos.map((photo, index) => (

                        <button
                          key={photo.photoId}
                          type="button"
                          aria-label={`View image ${index + 1}`}
                          onClick={() => {
                            setSelectedPhoto(index);
                            setImageError(false);
                          }}
                          className={`shrink-0 overflow-hidden rounded-lg border-2 ${
                            selectedPhoto === index
                              ? "border-red-600"
                              : "border-transparent"
                          }`}
                        >

                          <img
                            src={photo.photoUrl}
                            alt={`${vehicleName} ${index + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-20 w-24 object-cover"
                          />

                        </button>

                      ))}

                    </div>

                    <h2 className="mt-5 text-xl font-black">

                      {activeLot.manufactureYear}
                      {" "}
                      {vehicleName}

                    </h2>

                    <p className="mt-2 text-sm text-slate-500">

                      Vehicle #{activeLot.vehicleId}

                    </p>

                    <Link
                      to={`/vehicles/${activeLot.vehicleId}`}
                      className="mt-4 inline-flex text-sm font-bold text-red-600 hover:underline"
                    >

                      View Full Vehicle Details

                    </Link>

                  </section>

                  {/* VEHICLE SPECIFICATIONS */}

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                    <h2 className="mb-5 text-lg font-black">

                      Vehicle Specifications

                    </h2>

                    <div className="space-y-4">

                      <Specification
                        label="Brand"
                        value={activeLot.make}
                      />

                      <Specification
                        label="Model"
                        value={activeLot.model}
                      />

                      <Specification
                        label="Manufacture Year"
                        value={String(
                          activeLot.manufactureYear
                        )}
                      />

                      {vehicleLoading ? (

                        <p className="text-sm text-slate-400">

                          Loading specifications...

                        </p>

                      ) : vehicleError ? (

                        <Message
                          message={vehicleError}
                          type="error"
                        />

                      ) : vehicle && (

                        <>

                          <Specification
                            label="Registration"
                            value={
                              vehicle.registrationNumber ||
                              "Not specified"
                            }
                          />

                          <Specification
                            label="Mileage"
                            value={
                              vehicle.mileageKm == null
                                ? "Not specified"
                                : `${vehicle.mileageKm.toLocaleString()} km`
                            }
                          />

                          <Specification
                            label="Fuel Type"
                            value={
                              vehicle.fuelType ||
                              "Not specified"
                            }
                          />

                          <Specification
                            label="Transmission"
                            value={
                              vehicle.transmission ||
                              "Not specified"
                            }
                          />

                          <Specification
                            label="Colour"
                            value={
                              vehicle.colour ||
                              "Not specified"
                            }
                          />

                        </>

                      )}

                    </div>

                    {vehicle?.description && (

                      <div className="mt-5 border-t border-slate-100 pt-5">

                        <p className="text-xs font-bold uppercase text-slate-500">

                          Description

                        </p>

                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">

                          {vehicle.description}

                        </p>

                      </div>

                    )}

                  </section>

                  {/* REAL BIDDING PANEL */}

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                    <div className="flex items-center justify-between">

                      <h2 className="text-lg font-black">

                        Live Bidding

                      </h2>

                      <span
                        className={`rounded px-3 py-1 text-xs font-bold ${
                          isLive
                            ? "bg-red-100 text-red-600"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >

                        {lotState}

                      </span>

                    </div>

                    {/* COUNTDOWN */}

                    <div className="mt-6 rounded-xl bg-slate-900 p-5 text-center text-white">

                      <Clock3
                        size={23}
                        className="mx-auto text-red-400"
                      />

                      <p className="mt-3 text-xs uppercase tracking-widest text-slate-400">

                        {lotState === "Upcoming"
                          ? "Auction Starts In"
                          : "Time Remaining"}

                      </p>

                      <p className="mt-3 font-mono text-3xl font-black tabular-nums">

                        {formatCountdown(
                          Number.isFinite(seconds)
                            ? seconds
                            : 0
                        )}

                      </p>

                      {isLive && (

                        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">

                          <div
                            className="h-full rounded-full bg-red-500 transition-all"
                            style={{
                              width:
                                `${remainingPercentage}%`,
                            }}
                          />

                        </div>

                      )}

                    </div>

                    {/* DATABASE STARTING PRICE */}

                    <div className="mt-6">

                      <p className="text-xs uppercase text-slate-500">

                        Starting Price

                      </p>

                      <p className="mt-2 text-xl font-black">

                        {formatAmount(
                          activeLot.startingPrice
                        )}

                      </p>

                    </div>

                    {/* DATABASE HIGHEST BID */}

                    <div className="mt-5 border-y border-slate-100 py-5">

                      <p className="text-xs uppercase text-slate-500">

                        Current Highest Bid

                      </p>

                      <p className="mt-2 break-words text-2xl font-black text-red-600">

                        {!isBidder
                          ? "Login required"
                          : bidsLoading
                          ? "Loading..."
                          : bidHistoryError
                          ? "Unavailable"
                          : highestBid === null
                          ? "No bids yet"
                          : formatAmount(
                              highestBid
                            )}

                      </p>

                    </div>

                    <div className="mt-5">

                      <Specification
                        label="Minimum Increment"
                        value={formatAmount(
                          activeLot.minimumIncrement
                        )}
                      />

                    </div>

                    {/* AUTHORIZED BIDDING */}

                    {sessionLoading ? (

                      <p className="mt-6 text-sm text-slate-500">

                        Checking user session...

                      </p>

                    ) : !isBidder ? (

                      <div className="mt-6 rounded-lg bg-slate-100 p-4 text-center">

                        <LockKeyhole
                          size={25}
                          className="mx-auto text-slate-400"
                        />

                        <p className="mt-3 text-xs leading-6 text-slate-600">

                          You must log in as a
                          registered bidder to
                          place bids.

                        </p>

                        {!session && (

                          <Link
                            to="/login"
                            className="mt-4 block rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white"
                          >

                            Login to Bid

                          </Link>

                        )}

                      </div>

                    ) : (

                      <form
                        onSubmit={placeBid}
                        className="mt-6 space-y-4"
                      >

                        <p className="text-xs text-slate-500">

                          Minimum next bid:{" "}

                          <strong>

                            {bidsLoading ||
                            bidHistoryError
                              ? "Unavailable"
                              : formatAmount(
                                  minimumBid
                                )}

                          </strong>

                        </p>

                        <input
                          type="number"
                          step="0.01"
                          min={minimumBid}
                          required
                          disabled={!canBid}
                          value={bidAmount}
                          onChange={(event) =>
                            setBidAmount(
                              event.target.value
                            )
                          }
                          placeholder="Enter bid amount"
                          className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-red-500 disabled:bg-slate-100"
                        />

                        <button
                          type="button"
                          disabled={!canBid}
                          onClick={() =>
                            setBidAmount(
                              minimumBid.toFixed(2)
                            )
                          }
                          className="w-full rounded-lg bg-slate-100 px-4 py-3 text-sm font-bold disabled:opacity-50"
                        >

                          Use Minimum Bid

                        </button>

                        <button
                          type="submit"
                          disabled={!canBid}
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-4 font-black text-white hover:bg-red-700 disabled:opacity-40"
                        >

                          {placingBid ? (

                            <LoaderCircle
                              size={18}
                              className="animate-spin"
                            />

                          ) : (

                            <Gavel size={18} />

                          )}

                          {placingBid
                            ? "Placing Bid..."
                            : isLive
                            ? "Place Bid"
                            : "Bidding Unavailable"}

                        </button>

                      </form>

                    )}

                    {bidHistoryError && (

                      <Message
                        message={bidHistoryError}
                        type="error"
                      />

                    )}

                    {bidError && (

                      <Message
                        message={bidError}
                        type="error"
                      />

                    )}

                    {bidSuccess && (

                      <Message
                        message={bidSuccess}
                        type="success"
                      />

                    )}

                  </section>

                </div>

                {/* CURRENT AUCTION SUMMARY */}

                <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4">

                  <div>

                    <p className="text-xs font-semibold uppercase text-red-600">

                      Selected Auction Lot

                    </p>

                    <p className="mt-2 font-black">

                      Lot #{activeLot.lotNumber}
                      {" — "}
                      {vehicleName}

                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-slate-500">

                      Bidding Ends

                    </p>

                    <p className="mt-2 font-bold text-red-600">

                      {formatDate(
                        activeLot.biddingEndsAt
                      )}

                    </p>

                  </div>

                </section>

              </>

            )}

            {/* QUEUE / BID HISTORY TABS */}

            <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">

              <div className="flex flex-wrap gap-2">

                <button
                  type="button"
                  onClick={() =>
                    setActiveTab("queue")
                  }
                  className={`rounded-lg px-5 py-3 text-sm font-bold ${
                    activeTab === "queue"
                      ? "bg-red-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >

                  Auction Queue

                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActiveTab("bids")
                  }
                  className={`rounded-lg px-5 py-3 text-sm font-bold ${
                    activeTab === "bids"
                      ? "bg-red-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >

                  Previous Bids

                </button>

              </div>

            </section>

            {/* REAL DATABASE AUCTION QUEUE */}

            {activeTab === "queue" ? (

              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-100 p-5">

                  <h2 className="text-lg font-black">

                    Auction Vehicle Queue

                  </h2>

                  <p className="mt-2 text-xs text-slate-500">

                    {lots.length} registered lots

                  </p>

                </div>

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[700px] text-left text-sm">

                    <thead className="bg-slate-100 text-xs uppercase text-slate-500">

                      <tr>
                        <th className="p-4">Lot</th>
                        <th className="p-4">Vehicle</th>
                        <th className="p-4">Year</th>
                        <th className="p-4">Starting Price</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Action</th>
                      </tr>

                    </thead>

                    <tbody>

                      {lots.map((lot) => (

                        <tr
                          key={lot.lotId}
                          className={`border-t border-slate-100 ${
                            lot.lotId ===
                            selectedLotId
                              ? "bg-red-50"
                              : "hover:bg-slate-50"
                          }`}
                        >

                          <td className="p-4 font-bold text-red-600">

                            #{lot.lotNumber}

                          </td>

                          <td className="p-4 font-semibold">

                            {lot.make} {lot.model}

                          </td>

                          <td className="p-4">

                            {lot.manufactureYear}

                          </td>

                          <td className="p-4 font-semibold">

                            {formatAmount(
                              lot.startingPrice
                            )}

                          </td>

                          <td className="p-4">

                            {getLotState(
                              lot,
                              now
                            )}

                          </td>

                          <td className="p-4">

                            <button
                              type="button"
                              disabled={placingBid}
                              onClick={() =>
                                setSelectedLotId(
                                  lot.lotId
                                )
                              }
                              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >

                              {lot.lotId ===
                              selectedLotId
                                ? "Selected"
                                : "View Lot"}

                            </button>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                  {lots.length === 0 && (

                    <p className="py-12 text-center text-sm text-slate-400">

                      No vehicles assigned.

                    </p>

                  )}

                </div>

              </section>

            ) : (

              /* REAL BID HISTORY */

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                <h2 className="mb-5 text-lg font-black">

                  Previous Bids

                </h2>

                {!isBidder ? (

                  <p className="py-10 text-center text-sm text-slate-500">

                    Log in as a bidder to
                    access bid history.

                  </p>

                ) : bidsLoading ? (

                  <LoaderCircle
                    size={30}
                    className="mx-auto my-10 animate-spin text-red-600"
                  />

                ) : bidHistoryError ? (

                  <Message
                    message={bidHistoryError}
                    type="error"
                  />

                ) : bids.length === 0 ? (

                  <div className="py-12 text-center">

                    <Gavel
                      size={40}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-4 text-sm text-slate-500">

                      No bids have been placed
                      for this vehicle lot.

                    </p>

                  </div>

                ) : (

                  <div className="space-y-3">

                    {[...bids]
                      .sort(
                        (a, b) =>
                          b.amount - a.amount
                      )
                      .map((bid, index) => (

                        <div
                          key={bid.bidId}
                          className={`flex items-center justify-between gap-4 rounded-lg border p-4 ${
                            index === 0
                              ? "border-green-200 bg-green-50"
                              : "border-slate-100"
                          }`}
                        >

                          <div>

                            <p className="text-sm font-bold">

                              Bid #{bid.bidId}

                            </p>

                            <p className="mt-1 text-xs text-slate-500">

                              {formatDate(
                                bid.placedAt
                              )}

                            </p>

                          </div>

                          <div className="text-right">

                            <p className="font-black text-red-600">

                              {formatAmount(
                                bid.amount
                              )}

                            </p>

                            {index === 0 && (

                              <p className="mt-1 text-xs font-bold text-green-600">

                                Highest Bid

                              </p>

                            )}

                          </div>

                        </div>

                      ))}

                  </div>

                )}

              </section>

            )}

            {/* DATABASE CONNECTION NOTICE */}

            <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-500">

              Auction events, vehicle lots, vehicle
              photographs and bidding records are
              retrieved from the Vehicle Auction API.
              Auction status and bid history are
              refreshed every five seconds.

            </div>

          </main>

        </div>

      )}

    </div>
  );
}

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function Specification({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">

      <span className="text-xs text-slate-500">

        {label}

      </span>

      <span className="break-words text-right text-sm font-semibold">

        {value}

      </span>

    </div>
  );
}

function SidebarStat({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3">

      <span className="text-xs text-slate-500">

        {label}

      </span>

      <span className="text-lg font-black text-red-600">

        {value}

      </span>

    </div>
  );
}

function Message({
  message,
  type,
}: {
  message: string;
  type: "error" | "success";
}) {
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs leading-5 ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-600"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >

      {type === "error" ? (

        <AlertCircle
          size={17}
          className="shrink-0"
        />

      ) : (

        <CheckCircle2
          size={17}
          className="shrink-0"
        />

      )}

      {message}

    </div>
  );
}