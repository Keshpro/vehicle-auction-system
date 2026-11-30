import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowLeft,
  BarChart3,
  CarFront,
  Users,
  Warehouse,
  Images,
  Tags,
  Gavel,
  RefreshCw,
  Download,
  LoaderCircle,
  AlertCircle,
  Fuel,
  CalendarDays,
  Database,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const panelClass =
  "rounded-xl border border-white/10 bg-[#171719] p-5 md:p-6";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg " +
  "border border-white/10 px-4 py-3 text-sm transition " +
  "hover:border-[#c6a667] disabled:opacity-50";

// ==========================================
// INTERFACES
// ==========================================

interface DashboardSummary {
  totalVehicles: number;
  totalConsignors: number;
  totalYards: number;
  totalPhotos: number;
  totalBrands: number;
  vehiclesInAuctions: number;
  unassignedVehicles: number;
}

type ReportValue =
  | string
  | number
  | boolean
  | null;

type ReportRow = Record<string, ReportValue>;

type ReportKey =
  | "brands"
  | "fuel-types"
  | "monthly"
  | "yards"
  | "consignors"
  | "auctions"
  | "inventory";

interface ReportDefinition {
  key: ReportKey;
  title: string;
  description: string;
}

interface ChartItem {
  label: string;
  value: number;
}

// ==========================================
// REPORT DEFINITIONS
// ==========================================

const reports: ReportDefinition[] = [
  {
    key: "brands",
    title: "Vehicle Brand Report",
    description:
      "Vehicle distribution and statistics by manufacturer.",
  },
  {
    key: "fuel-types",
    title: "Fuel Type Report",
    description:
      "Vehicle inventory grouped by fuel type.",
  },
  {
    key: "monthly",
    title: "Monthly Registration Report",
    description:
      "Number of vehicle records added each month.",
  },
  {
    key: "yards",
    title: "Yard Location Report",
    description:
      "Vehicle distribution across storage locations.",
  },
  {
    key: "consignors",
    title: "Consignor Report",
    description:
      "Vehicle ownership and consignor statistics.",
  },
  {
    key: "auctions",
    title: "Auction Assignment Report",
    description:
      "Vehicles assigned to auction lots.",
  },
  {
    key: "inventory",
    title: "Complete Vehicle Inventory",
    description:
      "Detailed vehicle inventory records.",
  },
];

const initialReports: Record<
  ReportKey,
  ReportRow[]
> = {
  brands: [],
  "fuel-types": [],
  monthly: [],
  yards: [],
  consignors: [],
  auctions: [],
  inventory: [],
};

// ==========================================
// API REQUEST
// ==========================================

async function apiRequest<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/api/vehicle-reports${endpoint}`,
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

    let message =
      `Request failed (${response.status}).`;

    if (response.status === 401) {
      message =
        "Login is required or Demo Mode is disabled.";
    }

    if (response.status === 403) {
      message =
        "You do not have permission to access reports.";
    }

    if (response.status === 404) {
      message =
        "Report API endpoint was not found.";
    }

    throw new Error(
      result?.message ||
        result?.title ||
        message
    );
  }

  return response.json() as Promise<T>;
}

// ==========================================
// FORMAT HELPERS
// ==========================================

function formatNumber(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number.toLocaleString()
    : "—";
}

function numericValue(value: unknown): number {
  const result = Number(value ?? 0);

  return Number.isFinite(result)
    ? Math.max(0, result)
    : 0;
}

function formatColumnName(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function formatCell(value: ReportValue): string {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  }

  return String(value);
}

function monthLabel(
  year: ReportValue,
  month: ReportValue
): string {
  const y = Number(year);
  const m = Number(month);

  if (
    !Number.isInteger(y) ||
    !Number.isInteger(m) ||
    m < 1 ||
    m > 12
  ) {
    return `${year ?? ""}-${month ?? ""}`;
  }

  return new Date(y, m - 1, 1)
    .toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
}

// ==========================================
// CSV EXPORT
// ==========================================

function exportCSV(
  rows: ReportRow[],
  filename: string
) {
  if (rows.length === 0) return;

  const columns = Array.from(
    new Set(
      rows.flatMap((row) => Object.keys(row))
    )
  );

  function escapeCSV(value: unknown): string {
    let text =
      value === null || value === undefined
        ? ""
        : String(value);

    // Prevent spreadsheet formula injection.

    if (
      typeof value === "string" &&
      /^[\s]*[=+\-@]/.test(text)
    ) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const header = columns
    .map((column) =>
      escapeCSV(formatColumnName(column))
    )
    .join(",");

  const records = rows.map((row) =>
    columns
      .map((column) => escapeCSV(row[column]))
      .join(",")
  );

  const csv = [
    header,
    ...records,
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csv],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `${filename}.csv`;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function VehicleReportsPage() {
  const [summary, setSummary] =
    useState<DashboardSummary | null>(null);

  const [reportData, setReportData] =
    useState<Record<ReportKey, ReportRow[]>>(
      initialReports
    );

  const [reportErrors, setReportErrors] =
    useState<
      Partial<Record<ReportKey, string>>
    >({});

  const [summaryError, setSummaryError] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [activeReport, setActiveReport] =
    useState<ReportKey>("brands");

  const [search, setSearch] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [updatedAt, setUpdatedAt] =
    useState<Date | null>(null);

  // ==========================================
  // LOAD REPORT DATA
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setSummaryError("");
    setReportErrors({});

    async function loadSummary() {
      try {
        const data =
          await apiRequest<DashboardSummary>(
            "/summary",
            controller.signal
          );

        if (
          !data ||
          typeof data.totalVehicles !== "number"
        ) {
          throw new Error(
            "Invalid dashboard summary response."
          );
        }

        if (!controller.signal.aborted) {
          setSummary(data);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setSummary(null);

        setSummaryError(
          err instanceof Error
            ? err.message
            : "Unable to load summary."
        );
      }
    }

    async function loadReport(
      report: ReportDefinition
    ) {
      try {
        const data =
          await apiRequest<ReportRow[]>(
            `/${report.key}`,
            controller.signal
          );

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid report API response."
          );
        }

        if (!controller.signal.aborted) {
          setReportData((previous) => ({
            ...previous,
            [report.key]: data,
          }));
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        setReportData((previous) => ({
          ...previous,
          [report.key]: [],
        }));

        setReportErrors((previous) => ({
          ...previous,

          [report.key]:
            err instanceof Error
              ? err.message
              : "Unable to load report.",
        }));
      }
    }

    async function loadAllReports() {
      try {
        await Promise.all([
          loadSummary(),
          ...reports.map(loadReport),
        ]);

        if (!controller.signal.aborted) {
          setUpdatedAt(new Date());
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAllReports();

    return () => controller.abort();
  }, [refreshKey]);

  // ==========================================
  // CHART DATA
  // ==========================================

  const brandChart: ChartItem[] =
    reportData.brands
      .map((row) => ({
        label: String(
          row.brand ??
            row.make ??
            "Unknown"
        ),

        value: numericValue(
          row.totalVehicles
        ),
      }))
      .sort((a, b) => b.value - a.value);

  const fuelChart: ChartItem[] =
    reportData["fuel-types"]
      .map((row) => ({
        label: String(
          row.fuelType ??
            "Not specified"
        ),

        value: numericValue(
          row.totalVehicles
        ),
      }))
      .sort((a, b) => b.value - a.value);

  const monthlyChart: ChartItem[] =
    [...reportData.monthly]
      .sort(
        (a, b) =>
          Number(a.reportYear) -
            Number(b.reportYear) ||
          Number(a.reportMonth) -
            Number(b.reportMonth)
      )
      .map((row) => ({
        label: monthLabel(
          row.reportYear,
          row.reportMonth
        ),

        value: numericValue(
          row.vehiclesAdded
        ),
      }))
      .slice(-12);

  const yardChart: ChartItem[] =
    reportData.yards
      .map((row) => ({
        label: String(
          row.locationName ??
            row.yardName ??
            "Unknown yard"
        ),

        value: numericValue(
          row.totalVehicles
        ),
      }))
      .sort((a, b) => b.value - a.value);

  // ==========================================
  // ACTIVE REPORT TABLE
  // ==========================================

  const currentReport = reports.find(
    (report) =>
      report.key === activeReport
  );

  const currentRows =
    reportData[activeReport];

  const filteredRows = currentRows.filter(
    (row) =>
      Object.values(row)
        .join(" ")
        .toLowerCase()
        .includes(
          search.trim().toLowerCase()
        )
  );

  const tableColumns = Array.from(
    new Set(
      currentRows.flatMap(
        (row) => Object.keys(row)
      )
    )
  );

  const auctionPercentage =
    summary && summary.totalVehicles > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (
              summary.vehiclesInAuctions /
              summary.totalVehicles
            ) * 100
          )
        )
      : 0;

  // ==========================================
  // UI
  // ==========================================

  return (
    <main className="min-h-screen bg-[#0b0b0c] text-white">
      <div className="mx-auto max-w-[1600px] px-5 py-10 md:px-8">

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
              <BarChart3
                size={32}
                className="text-[#c6a667]"
              />
            </div>

            <div>

              <p className="text-xs uppercase tracking-[0.3em] text-[#c6a667]">
                AUREUM AUCTIONS
              </p>

              <h1 className="mt-2 text-3xl font-bold">
                Vehicle Reports & Statistics
              </h1>

              <p className="mt-2 text-sm text-zinc-400">
                Database-powered vehicle inventory analytics.
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              setRefreshKey(
                (previous) => previous + 1
              )
            }
            className={buttonClass}
          >

            <RefreshCw
              size={18}
              className={
                loading ? "animate-spin" : ""
              }
            />

            Refresh Reports

          </button>

        </header>

        {/* NAVIGATION */}

        <nav className="mb-8 flex flex-wrap gap-3">

          <Link
            to="/vehicles/manage"
            className={buttonClass}
          >
            Vehicle Inventory
          </Link>

          <Link
            to="/vehicles/consignors"
            className={buttonClass}
          >
            Consignors
          </Link>

          <Link
            to="/vehicles/yards"
            className={buttonClass}
          >
            Yard Locations
          </Link>

          <Link
            to="/vehicles/reports"
            className="rounded-lg border border-[#c6a667] bg-[#c6a667]/10 px-4 py-3 text-sm text-[#c6a667]"
          >
            Reports & Statistics
          </Link>

        </nav>

        {/* DATABASE CONNECTION STATUS */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#c6a667]/20 bg-[#c6a667]/5 p-4">

          <div className="flex items-center gap-3">

            <Database
              size={21}
              className="text-[#c6a667]"
            />

            <div>

              <p className="text-sm font-medium">
                MySQL Database Analytics
              </p>

              <p className="mt-1 text-xs text-zinc-400">
                Reports generated through the Vehicle Auction API.
              </p>

            </div>

          </div>

          <p className="text-xs text-zinc-400">

            {loading
              ? "Loading reports..."
              : updatedAt
              ? `Last refresh: ${updatedAt.toLocaleString()}`
              : "Not refreshed"}

          </p>

        </div>

        {/* SUMMARY ERROR */}

        {summaryError && (

          <ErrorMessage
            message={summaryError}
          />

        )}

        {/* STATISTICS CARDS */}

        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">

          <StatCard
            label="Total Vehicles"
            value={loading ? "..." : formatNumber(summary?.totalVehicles)}
            icon={<CarFront size={23} />}
          />

          <StatCard
            label="Total Consignors"
            value={loading ? "..." : formatNumber(summary?.totalConsignors)}
            icon={<Users size={23} />}
          />

          <StatCard
            label="Yard Locations"
            value={loading ? "..." : formatNumber(summary?.totalYards)}
            icon={<Warehouse size={23} />}
          />

          <StatCard
            label="Vehicle Photos"
            value={loading ? "..." : formatNumber(summary?.totalPhotos)}
            icon={<Images size={23} />}
          />

          <StatCard
            label="Vehicle Brands"
            value={loading ? "..." : formatNumber(summary?.totalBrands)}
            icon={<Tags size={23} />}
          />

          <StatCard
            label="Vehicles in Auctions"
            value={loading ? "..." : formatNumber(summary?.vehiclesInAuctions)}
            icon={<Gavel size={23} />}
          />

          <StatCard
            label="Unassigned Vehicles"
            value={loading ? "..." : formatNumber(summary?.unassignedVehicles)}
            icon={<CarFront size={23} />}
          />

          <StatCard
            label="Auction Assignment Rate"
            value={
              loading
                ? "..."
                : summary
                ? `${auctionPercentage.toFixed(1)}%`
                : "—"
            }
            icon={<BarChart3 size={23} />}
          />

        </div>

        {/* AUCTION ASSIGNMENT OVERVIEW */}

        <section className={`mb-8 ${panelClass}`}>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-xl font-semibold">
                Auction Assignment Overview
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Percentage of registered vehicles assigned to auctions.
              </p>

            </div>

            <p className="text-3xl font-bold text-[#c6a667]">

              {loading
                ? "..."
                : summary
                ? `${auctionPercentage.toFixed(1)}%`
                : "—"}

            </p>

          </div>

          {!loading && summary && (

            <>

              <div className="h-4 overflow-hidden rounded-full bg-white/10">

                <div
                  className="h-full rounded-full bg-[#c6a667] transition-all duration-700"
                  style={{
                    width: `${auctionPercentage}%`,
                  }}
                />

              </div>

              <div className="mt-5 flex flex-wrap justify-between gap-4 text-sm">

                <div className="flex items-center gap-2">

                  <span className="h-3 w-3 rounded-full bg-[#c6a667]" />

                  Assigned:{" "}

                  {formatNumber(
                    summary.vehiclesInAuctions
                  )}

                </div>

                <div className="flex items-center gap-2 text-zinc-400">

                  <span className="h-3 w-3 rounded-full bg-zinc-600" />

                  Unassigned:{" "}

                  {formatNumber(
                    summary.unassignedVehicles
                  )}

                </div>

              </div>

            </>

          )}

        </section>

        {/* ANALYTICS CHARTS */}

        <div className="mb-8 grid gap-6 xl:grid-cols-2">

          <ReportChart
            title="Vehicle Brand Distribution"
            description="Top 10 manufacturers by vehicle count"
            icon={<Tags size={22} />}
            items={brandChart.slice(0, 10)}
            loading={loading}
            error={reportErrors.brands}
            color="#c6a667"
          />

          <ReportChart
            title="Fuel Type Distribution"
            description="Registered vehicles grouped by fuel type"
            icon={<Fuel size={22} />}
            items={fuelChart}
            loading={loading}
            error={reportErrors["fuel-types"]}
            color="#60a5fa"
          />

          <MonthlyChart
            items={monthlyChart}
            loading={loading}
            error={reportErrors.monthly}
          />

          <ReportChart
            title="Yard Vehicle Distribution"
            description="Vehicle count by storage location"
            icon={<Warehouse size={22} />}
            items={yardChart}
            loading={loading}
            error={reportErrors.yards}
            color="#34d399"
          />

        </div>

        {/* DATABASE REPORTS */}

        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#171719]">

          <div className="border-b border-white/10 p-6">

            <h2 className="text-xl font-semibold">
              Detailed Database Reports
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Browse and export results generated by database reports.
            </p>

          </div>

          {/* REPORT SELECTOR */}

          <div className="flex flex-wrap gap-2 border-b border-white/10 p-5">

            {reports.map((report) => (

              <button
                key={report.key}
                type="button"
                onClick={() => {
                  setActiveReport(report.key);
                  setSearch("");
                }}
                className={`rounded-lg px-4 py-2.5 text-sm transition ${
                  activeReport === report.key
                    ? "bg-[#c6a667] font-semibold text-black"
                    : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                }`}
              >

                {report.key === "fuel-types"
                  ? "Fuel Types"
                  : report.key.charAt(0).toUpperCase() +
                    report.key.slice(1)}

              </button>

            ))}

          </div>

          {/* ACTIVE REPORT HEADER */}

          <div className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 p-5">

            <div>

              <h3 className="text-lg font-semibold">
                {currentReport?.title}
              </h3>

              <p className="mt-2 text-xs text-zinc-400">
                {currentReport?.description}
              </p>

            </div>

            <button
              type="button"
              disabled={
                loading ||
                filteredRows.length === 0
              }
              onClick={() =>
                exportCSV(
                  filteredRows,
                  `vehicle-report-${activeReport}`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#c6a667] px-5 py-3 text-sm font-semibold text-black hover:bg-[#e5c785] disabled:opacity-40"
            >

              <Download size={18} />

              Export CSV

            </button>

          </div>

          {/* REPORT SEARCH */}

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search report records..."
              aria-label="Search report records"
              className="w-full max-w-md rounded-lg border border-white/10 bg-[#101012] px-4 py-3 text-sm outline-none focus:border-[#c6a667]"
            />

            <p className="text-sm text-zinc-400">

              {loading
                ? "Loading..."
                : `Showing ${filteredRows.length} of ${currentRows.length} records`}

            </p>

          </div>

          {/* REPORT TABLE */}

          {loading ? (

            <LoadingState />

          ) : reportErrors[activeReport] ? (

            <div className="p-5">

              <ErrorMessage
                message={
                  reportErrors[activeReport] ??
                  "Unable to load report."
                }
              />

            </div>

          ) : filteredRows.length === 0 ? (

            <EmptyState />

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left text-sm">

                <thead className="bg-[#101012] text-xs uppercase tracking-wider text-zinc-400">

                  <tr>

                    <th className="px-5 py-4">
                      #
                    </th>

                    {tableColumns.map((column) => (

                      <th
                        key={column}
                        className="whitespace-nowrap px-5 py-4"
                      >

                        {formatColumnName(column)}

                      </th>

                    ))}

                    {activeReport === "inventory" && (
                      <th className="px-5 py-4">
                        Action
                      </th>
                    )}

                  </tr>

                </thead>

                <tbody>

                  {filteredRows.map((row, index) => (

                    <tr
                      key={index}
                      className="border-t border-white/5 hover:bg-white/[0.03]"
                    >

                      <td className="px-5 py-4 text-zinc-500">

                        {index + 1}

                      </td>

                      {tableColumns.map((column) => (

                        <td
                          key={column}
                          className="max-w-[300px] break-words px-5 py-4 text-zinc-300"
                        >

                          {formatCell(row[column])}

                        </td>

                      ))}

                      {activeReport === "inventory" && (

                        <td className="px-5 py-4">

                          {row.vehicleId != null ? (

                            <Link
                              to={`/vehicles/${row.vehicleId}`}
                              className="whitespace-nowrap text-[#c6a667] hover:underline"
                            >

                              View Vehicle

                            </Link>

                          ) : "—"}

                        </td>

                      )}

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

        {/* DATABASE TECHNOLOGY INFORMATION */}

        <section className={`mt-8 ${panelClass}`}>

          <div className="mb-5 flex items-center gap-3">

            <Database
              size={24}
              className="text-[#c6a667]"
            />

            <h2 className="text-xl font-semibold">
              Database Report Architecture
            </h2>

          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

            <TechnologyCard
              title="Stored Procedures"
              description="Predefined SQL operations for dashboard and report generation."
            />

            <TechnologyCard
              title="Database Views"
              description="Combined vehicle, consignor, yard and auction information."
            />

            <TechnologyCard
              title="Aggregate Functions"
              description="COUNT, AVG and GROUP BY used for inventory statistics."
            />

            <TechnologyCard
              title="SQL JOIN Operations"
              description="Relational data retrieved across associated database tables."
            />

          </div>

        </section>

        <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-zinc-500">

          <span>
            AUREUM AUCTIONS — Vehicle Analytics
          </span>

          <span>
            Advanced Database Management System
          </span>

        </footer>

      </div>
    </main>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#171719] p-5">

      <div className="flex items-start justify-between gap-3">

        <p className="text-xs uppercase leading-5 tracking-wider text-zinc-400">

          {label}

        </p>

        <div className="shrink-0 rounded-lg bg-[#c6a667]/10 p-2.5 text-[#c6a667]">

          {icon}

        </div>

      </div>

      <p className="mt-4 text-3xl font-bold text-[#c6a667]">

        {value}

      </p>

    </div>
  );
}

// ==========================================
// HORIZONTAL BAR CHART
// ==========================================

function ReportChart({
  title,
  description,
  icon,
  items,
  loading,
  error,
  color,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  items: ChartItem[];
  loading: boolean;
  error?: string;
  color: string;
}) {
  const maximum = Math.max(
    1,
    ...items.map((item) => item.value)
  );

  return (
    <section className={panelClass}>

      <div className="mb-7 flex items-center gap-3">

        <div className="rounded-lg bg-white/5 p-3 text-[#c6a667]">

          {icon}

        </div>

        <div>

          <h2 className="text-lg font-semibold">

            {title}

          </h2>

          <p className="mt-1 text-xs text-zinc-400">

            {description}

          </p>

        </div>

      </div>

      {loading ? (

        <LoadingState />

      ) : error ? (

        <ErrorMessage message={error} />

      ) : items.length === 0 ? (

        <EmptyState />

      ) : (

        <div className="max-h-[450px] space-y-5 overflow-y-auto pr-2">

          {items.map((item, index) => (

            <div
              key={`${item.label}-${index}`}
              className="space-y-2"
            >

              <div className="flex items-center justify-between gap-3 text-sm">

                <p className="break-words text-zinc-300">

                  {item.label}

                </p>

                <span className="font-semibold">

                  {formatNumber(item.value)}

                </span>

              </div>

              <div className="h-3 overflow-hidden rounded-full bg-white/5">

                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${(item.value / maximum) * 100}%`,
                    backgroundColor: color,
                  }}
                />

              </div>

            </div>

          ))}

        </div>

      )}

    </section>
  );
}

// ==========================================
// MONTHLY VERTICAL BAR CHART
// ==========================================

function MonthlyChart({
  items,
  loading,
  error,
}: {
  items: ChartItem[];
  loading: boolean;
  error?: string;
}) {
  const maximum = Math.max(
    1,
    ...items.map((item) => item.value)
  );

  return (
    <section className={panelClass}>

      <div className="mb-7 flex items-center gap-3">

        <div className="rounded-lg bg-white/5 p-3 text-[#c6a667]">

          <CalendarDays size={22} />

        </div>

        <div>

          <h2 className="text-lg font-semibold">
            Monthly Vehicle Registrations
          </h2>

          <p className="mt-1 text-xs text-zinc-400">
            Latest 12 reported months
          </p>

        </div>

      </div>

      {loading ? (

        <LoadingState />

      ) : error ? (

        <ErrorMessage message={error} />

      ) : items.length === 0 ? (

        <EmptyState />

      ) : (

        <div className="overflow-x-auto">

          <div className="flex min-w-[400px] items-end justify-around gap-3 border-b border-white/10 px-2 pt-5">

            {items.map((item, index) => (

              <div
                key={`${item.label}-${index}`}
                className="flex min-w-[30px] flex-1 flex-col items-center"
              >

                <div className="flex h-[220px] w-full flex-col justify-end">

                  <p className="mb-2 text-center text-xs font-semibold text-[#c6a667]">

                    {item.value}

                  </p>

                  <div
                    title={`${item.label}: ${item.value} vehicles`}
                    className="mx-auto w-full max-w-[45px] rounded-t-md bg-gradient-to-t from-[#8d753c] to-[#e5c785] transition-all duration-700"
                    style={{
                      height: `${(item.value / maximum) * 180}px`,
                    }}
                  />

                </div>

                <p className="py-3 text-center text-[10px] leading-4 text-zinc-400">

                  {item.label}

                </p>

              </div>

            ))}

          </div>

        </div>

      )}

    </section>
  );
}

// ==========================================
// TECHNOLOGY CARD
// ==========================================

function TechnologyCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.03] p-5">

      <Database
        size={23}
        className="mb-4 text-[#c6a667]"
      />

      <h3 className="font-semibold">
        {title}
      </h3>

      <p className="mt-3 text-xs leading-6 text-zinc-400">

        {description}

      </p>

    </div>
  );
}

// ==========================================
// LOADING STATE
// ==========================================

function LoadingState() {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-4">

      <LoaderCircle
        size={35}
        className="animate-spin text-[#c6a667]"
      />

      <p className="text-sm text-zinc-400">
        Loading database records...
      </p>

    </div>
  );
}

// ==========================================
// EMPTY STATE
// ==========================================

function EmptyState() {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 p-5 text-center">

      <BarChart3
        size={45}
        className="text-[#c6a667]/40"
      />

      <p className="font-medium">
        No Report Records Found
      </p>

      <p className="text-xs text-zinc-400">
        No database records match this report.
      </p>

    </div>
  );
}

// ==========================================
// ERROR STATE
// ==========================================

function ErrorMessage({
  message,
}: {
  message: string;
}) {
  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
    >

      <AlertCircle
        size={19}
        className="shrink-0"
      />

      {message}

    </div>
  );
}