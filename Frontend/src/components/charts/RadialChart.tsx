import type { ApexNonAxisChartSeries, ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/contexts/theme/useTheme";
import { chartBase } from "@/utils/chartDefaults";

export interface RadialChartProps {
    /** Percentages (0-100), one per gauge. */
    series?: ApexNonAxisChartSeries;
    labels?: string[];
    height?: number | string;
    title?: string;
    colors?: string[];
}

export function RadialChart({ series = [], labels = [], height = 300, title, colors }: RadialChartProps) {
    const { isDark } = useTheme();

    const options: ApexOptions = {
        ...chartBase,
        ...(isDark ? { theme: { mode: "dark" } } : {}),
        ...(colors ? { colors } : {}),
        // foreColor drives the radial label text; without it the value/name render
        // near-white on the light surface (the "white gauge" bug).
        chart: { ...chartBase.chart, type: "radialBar", foreColor: isDark ? "#ffffffcc" : "#171A20" },
        labels,
        plotOptions: {
            radialBar: {
                // Track must follow the theme — a light track on the dark editorial
                // surface (and vice-versa) is what made the gauges look blank.
                track: { background: isDark ? "rgba(255,255,255,0.08)" : "#EDF0F4", strokeWidth: "80%" },
                dataLabels: {
                    name: {
                        fontFamily: "inherit",
                        fontWeight: 700,
                        fontSize: "13px",
                        color: isDark ? "#ffffffcc" : "#171A20",
                    },
                    value: {
                        fontFamily: "inherit",
                        fontWeight: 700,
                        fontSize: "20px",
                        color: isDark ? "#ffffff" : "#171A20",
                    },
                },
                hollow: { size: "30%" },
            },
        },
        // Omit the key when there is no title: an explicit `undefined` overrides Apex's `title: {}` default and crashes mount.
        ...(title ? { title: { text: title, style: { fontFamily: "inherit", fontWeight: 700 } } } : {}),
    };

    return <ReactApexChart type="radialBar" options={options} series={series} height={height} />;
}
