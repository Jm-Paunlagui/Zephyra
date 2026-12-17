import type { ApexOptions } from "apexcharts";
import { CHART_SERIES_DARK, CHART_SERIES_LIGHT } from "@/utils/tokens";

// ApexCharts runtime honours `easing`, but its published `animations` type omits it. Hoisted so the
// excess-property check does not fire while the literal stays narrow.
const animations = { enabled: true, easing: "easeinout", speed: 600 } as const;

export const chartBase: ApexOptions = {
    chart: {
        fontFamily: "inherit",
        toolbar: { show: false },
        animations,
        background: "transparent",
    },
    dataLabels: { enabled: false },
    grid: {
        borderColor: "#D9DDE3",
        strokeDashArray: 4,
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: true } },
    },
    tooltip: {
        theme: "light",
        style: { fontFamily: "inherit", fontSize: "12px" },
        x: { show: true },
    },
    legend: {
        fontFamily: "inherit",
        fontSize: "12px",
        fontWeight: 700,
    },
    stroke: { curve: "smooth", width: 2.5 },
    colors: [...CHART_SERIES_LIGHT],
};

export const darkChartBase: ApexOptions = {
    ...chartBase,
    chart: { ...chartBase.chart, background: "transparent" },
    grid: { ...chartBase.grid, borderColor: "#2D3036" },
    tooltip: { ...chartBase.tooltip, theme: "dark" },
    colors: [...CHART_SERIES_DARK],
    theme: { mode: "dark" },
};
