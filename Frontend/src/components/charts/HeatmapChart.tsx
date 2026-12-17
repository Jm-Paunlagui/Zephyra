import type { ApexAxisChartSeries, ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/contexts/theme/useTheme";
import { chartBase } from "@/utils/chartDefaults";

export interface HeatmapChartProps {
    series?: ApexAxisChartSeries;
    height?: number | string;
    title?: string;
}

export function HeatmapChart({ series = [], height = 300, title }: HeatmapChartProps) {
    const { isDark } = useTheme();

    const options: ApexOptions = {
        ...chartBase,
        ...(isDark ? { theme: { mode: "dark" } } : {}),
        chart: { ...chartBase.chart, type: "heatmap" },
        plotOptions: {
            heatmap: {
                shadeIntensity: 0.6,
                radius: 6,
                colorScale: {
                    // Sequential teal ramp: ordinal, every bin >= 2:1 against its surface (brand spec 2.2).
                    ranges: [
                        { from: 0, to: 25, color: isDark ? "#0B6C7A" : "#62BDC9", name: "low" },
                        { from: 26, to: 50, color: "#1A97A5", name: "med" },
                        { from: 51, to: 75, color: isDark ? "#62BDC9" : "#0B6C7A", name: "high" },
                        { from: 76, to: 100, color: isDark ? "#95D4DD" : "#052E36", name: "peak" },
                    ],
                },
            },
        },
        // Omit the key when there is no title: an explicit `undefined` overrides Apex's `title: {}` default and crashes mount.
        ...(title ? { title: { text: title, style: { fontFamily: "inherit", fontWeight: 700 } } } : {}),
    };

    return <ReactApexChart type="heatmap" options={options} series={series} height={height} />;
}
