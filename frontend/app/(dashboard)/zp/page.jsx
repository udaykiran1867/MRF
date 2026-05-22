"use client";
import {
  Home,
  Users,
  Truck,
  Building2,
  Droplets,
  Leaf,
  Trash,
  ShoppingCart,
  Factory,
  Package,
  Scale,
  TrendingDown,
  TrendingUp,
  GraduationCap,
  FileText,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useDataStore } from "@/lib/store";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
export default function ZPDashboard() {
  const {
    zpSetup,
    dashboardMetrics,
    taluks,
    fetchDashboardMetrics,
    fetchTaluks,
  } = useDataStore();
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedTalukIds, setSelectedTalukIds] = useState([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  useEffect(() => {
    fetchDashboardMetrics().catch(() => null);
    fetchTaluks().catch(() => null);

    if (!supabase) return () => {};

    const tables = [
      "gps",
      "taluks",
      "daily_waste_entries",
      "financial_entries",
      "waste_received",
      "swm_sheds",
    ];

    const channels = tables.map((table) =>
      supabase
        .channel(`zp-dashboard-${table}`)
        .on("postgres_changes", { event: "*", schema: "public", table }, () => {
          fetchDashboardMetrics().catch(() => null);
        })
        .subscribe(),
    );

    return () => {
      channels.forEach((channel) => {
        supabase.removeChannel(channel).catch(() => null);
      });
    };
  }, [fetchDashboardMetrics, fetchTaluks]);
  const toggleTaluk = (talukId) => {
    setSelectedTalukIds((current) =>
      current.includes(talukId)
        ? current.filter((id) => id !== talukId)
        : [...current, talukId],
    );
  };

  const generatePdfReport = async () => {
    if (selectedTalukIds.length === 0) {
      toast.error("Select at least one taluk");
      return;
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      toast.error("Date From cannot be after Date To");
      return;
    }

    setIsGeneratingReport(true);
    try {
      const report = await api.getFinancialReport({
        talukIds: selectedTalukIds,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });

      const talukNames = (report.selectedTaluks || [])
        .map((taluk) => taluk.taluk_name || taluk.talukName || taluk.name)
        .filter(Boolean);

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: "a4",
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 36;

      const title = `${zpSetup?.zpName || "Zilla Panchayat"} - P & L Report`;
      const periodLabel =
        dateFrom || dateTo
          ? `${dateFrom || "Start"} to ${dateTo || "End"}`
          : "All Dates";
      const reportMonth =
        dateTo || dateFrom || new Date().toISOString().split("T")[0];

      doc.setFillColor(245, 245, 245);
      doc.rect(margin, 24, pageWidth - margin * 2, 52, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(
        (zpSetup?.zpName || "MRF YEDAPADAVU").toUpperCase(),
        pageWidth / 2,
        46,
        { align: "center" },
      );
      doc.setFontSize(14);
      doc.text(`P & L Report - ${periodLabel}`, pageWidth / 2, 66, {
        align: "center",
      });

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Taluks: ${talukNames.join(", ") || "All selected taluks"}`,
        margin,
        96,
      );
      if (zpSetup?.zpName) {
        doc.text(`ZP: ${zpSetup.zpName}`, margin, 112);
      }

      const totalRevenue = Number(report.summary?.totalRevenue || 0);
      const totalExpenses = Number(report.summary?.totalExpenses || 0);
      const grossMargin = totalRevenue - totalExpenses;

      autoTable(doc, {
        startY: 124,
        margin: { left: margin, right: margin },
        head: [["INCOME", "Amount"]],
        body: [
          [
            "Revenue from sale of waste",
            totalRevenue ? String(Math.round(totalRevenue)) : "-",
          ],
          ["Other Source of Revenue", "-"],
          ["Total Revenue", Number(totalRevenue).toLocaleString("en-IN")],
        ],
        styles: {
          font: "helvetica",
          fontSize: 10,
          cellPadding: 6,
          textColor: 40,
        },
        headStyles: {
          fillColor: [235, 235, 235],
          textColor: 30,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 250, 250] },
        columnStyles: { 1: { halign: "right" } },
      });

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 14,
        margin: { left: margin, right: margin },
        head: [["EXPENSES", "Amount"]],
        body: [
          ["Total Expenses", Number(totalExpenses).toLocaleString("en-IN")],
          ["Gross Margin", Number(grossMargin).toLocaleString("en-IN")],
        ],
        styles: {
          font: "helvetica",
          fontSize: 10,
          cellPadding: 6,
          textColor: 40,
        },
        headStyles: {
          fillColor: [235, 235, 235],
          textColor: 30,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 250, 250] },
        columnStyles: { 1: { halign: "right" } },
      });

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 16,
        margin: { left: margin, right: margin },
        head: [["Taluk", "Entries", "Revenue", "Expenses", "Profit/Loss"]],
        body: (report.talukBreakdown || []).map((row) => [
          row.talukName,
          String(row.entryCount || 0),
          Number(row.totalRevenue || 0).toLocaleString("en-IN"),
          Number(row.totalExpenses || 0).toLocaleString("en-IN"),
          `${Number(row.totalProfitLoss || 0) >= 0 ? "+" : ""}${Number(row.totalProfitLoss || 0).toLocaleString("en-IN")}`,
        ]),
        styles: {
          font: "helvetica",
          fontSize: 9,
          cellPadding: 5,
          textColor: 40,
        },
        headStyles: {
          fillColor: [235, 235, 235],
          textColor: 30,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 250, 250] },
      });

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 16,
        margin: { left: margin, right: margin },
        head: [["Date", "Taluk", "MRF", "Revenue", "Expenses", "Profit/Loss"]],
        body: (report.entries || []).map((entry) => [
          entry.date ? new Date(entry.date).toLocaleDateString() : "-",
          entry.talukName || "-",
          entry.mrfName || "-",
          Number(entry.total_revenue || 0).toLocaleString("en-IN"),
          Number(entry.expenses || 0).toLocaleString("en-IN"),
          `${Number(entry.profit_loss || 0) >= 0 ? "+" : ""}${Number(entry.profit_loss || 0).toLocaleString("en-IN")}`,
        ]),
        styles: {
          font: "helvetica",
          fontSize: 8.5,
          cellPadding: 4,
          textColor: 40,
        },
        headStyles: {
          fillColor: [235, 235, 235],
          textColor: 30,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [250, 250, 250] },
      });

      doc.save(`zp-financial-report-${reportMonth}.pdf`);
      setReportOpen(false);
      toast.success("PDF report downloaded successfully");
    } catch (error) {
      toast.error(error?.message || "Failed to generate report");
    } finally {
      setIsGeneratingReport(false);
    }
  };
  const metrics = dashboardMetrics || {
    totalTaluks: 0,
    totalGPs: 0,
    totalHouseholds: 0,
    totalShops: 0,
    totalInstitutions: 0,
    totalVehicles: 0,
    totalWetWaste: 0,
    totalDryWaste: 0,
    totalSanitaryWaste: 0,
    totalPlasticSold: 0,
    totalPlasticSentToRDF: 0,
    totalPlasticSentForRoad: 0,
    totalOtherWaste: 0,
    totalOtherNonBiodegradableWaste: 0,
    totalWasteHandled: 0,
    totalRevenue: 0,
    totalProfitLoss: 0,
    monthlyFinancials: [],
    totalUniqueVehicles: 0,
  };
  const stats = [
    {
      title: "Total Taluks",
      value: metrics.totalTaluks,
      icon: Building2,
      color: "text-chart-1",
      bgColor: "bg-chart-1/10",
    },
    {
      title: "Total GPs",
      value: metrics.totalGPs,
      icon: Home,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      title: "Households",
      value: metrics.totalHouseholds.toLocaleString(),
      icon: Users,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
    {
      title: "Vehicles",
      value:
        typeof metrics.totalUniqueVehicles === "number"
          ? metrics.totalUniqueVehicles.toLocaleString()
          : metrics.totalUniqueVehicles,
      icon: Truck,
      color: "text-chart-4",
      bgColor: "bg-chart-4/10",
    },
  ];
  const wasteData = [
    { name: "Wet Waste", value: metrics.totalWetWaste, color: "#3B82F6" }, // professional blue
    { name: "Dry Waste", value: metrics.totalDryWaste, color: "#16A34A" }, // professional green
    {
      name: "Sanitary Waste",
      value: metrics.totalSanitaryWaste,
      color: "#F97316",
    }, // professional orange
  ];
  const monthlyData = metrics.monthlyFinancials || [];
  const selectedTalukLabels = selectedTalukIds
    .map(
      (talukId) =>
        taluks.find((taluk) => taluk.id === talukId)?.taluk_name ||
        taluks.find((taluk) => taluk.id === talukId)?.talukName ||
        talukId,
    )
    .filter(Boolean);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold text-foreground">
            Zilla Panchayat Dashboard
          </h1>
          <p className="text-muted-foreground">
            {zpSetup
              ? `Welcome to ${zpSetup.zpName}`
              : "Aggregated metrics and administration"}
          </p>
        </div>
        <Dialog open={reportOpen} onOpenChange={setReportOpen}>
          <DialogTrigger asChild>
            <Button>
              <FileText className="mr-2 h-4 w-4" />
              Generate Report
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Generate Financial Report</DialogTitle>
              <DialogDescription>
                Select one or more taluks and a date range to download the
                P&amp;L report as PDF.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-5">
              <div>
                <p className="mb-3 text-sm font-medium">Taluks</p>
                <div className="grid gap-2 md:grid-cols-2">
                  {taluks.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No taluks available.
                    </p>
                  ) : (
                    taluks.map((taluk) => {
                      const talukName =
                        taluk.taluk_name || taluk.talukName || taluk.name;
                      const checked = selectedTalukIds.includes(taluk.id);
                      return (
                        <label
                          key={taluk.id}
                          className="flex items-center gap-3 rounded-lg border border-border/60 p-3 text-sm"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleTaluk(taluk.id)}
                          />
                          <span className="flex-1">{talukName}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Date From
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(event) => setDateFrom(event.target.value)}
                    className="bg-background"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Date To
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(event) => setDateTo(event.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedTalukLabels.map((label) => (
                  <Badge key={label} variant="secondary">
                    {label}
                  </Badge>
                ))}
              </div>
              <Button
                onClick={generatePdfReport}
                className="w-full"
                disabled={
                  isGeneratingReport ||
                  selectedTalukIds.length === 0 ||
                  (dateFrom && dateTo && dateFrom > dateTo)
                }
              >
                {isGeneratingReport ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Download PDF"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {!zpSetup?.isComplete && (
        <Card className="border-warning bg-warning/5">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-warning-foreground">
                Setup Incomplete
              </p>
              <p className="text-sm text-muted-foreground">
                Complete the one-time ZP setup
              </p>
            </div>
            <Button asChild>
              <Link href="/zp/setup">Complete Setup</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Wet Waste
              </CardTitle>
              <Droplets className="h-4 w-4 text-chart-1" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.totalWetWaste.toLocaleString()} kg
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dry Waste
              </CardTitle>
              <Leaf className="h-4 w-4 text-chart-2" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.totalDryWaste.toLocaleString()} kg
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Sanitary Waste
              </CardTitle>
              <Trash className="h-4 w-4 text-chart-3" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.totalSanitaryWaste.toLocaleString()} kg
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Waste Distribution</CardTitle>
            <CardDescription>Breakdown by waste type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={wasteData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    labelLine={false}
                  >
                    {wasteData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      padding: "8px 10px",
                    }}
                    labelStyle={{
                      color: "hsl(var(--muted-foreground))",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    itemStyle={{
                      color: "hsl(var(--foreground))",
                      fontSize: 13,
                    }}
                    formatter={(value) => [`${value.toLocaleString()} kg`, ""]}
                  />
                  <Legend
                    wrapperStyle={{
                      color: "hsl(var(--muted-foreground))",
                      fontSize: 16,
                      fontWeight: 600,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
            <CardDescription>Monthly financial overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={(value) => `₹${value / 1000}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      padding: "8px 10px",
                    }}
                    labelStyle={{
                      color: "hsl(var(--muted-foreground))",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    itemStyle={{
                      color: "hsl(var(--foreground))",
                      fontSize: 13,
                    }}
                    formatter={(value, name) => [
                      `₹${value.toLocaleString()}`,
                      name,
                    ]}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="#60a5fa"
                    radius={[4, 4, 0, 0]}
                    name="Revenue"
                  />
                  <Bar
                    dataKey="expenses"
                    fill="#f97316"
                    radius={[4, 4, 0, 0]}
                    name="Expenses"
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    wrapperStyle={{
                      color: "hsl(var(--muted-foreground))",
                      fontSize: 13,
                      fontWeight: 600,
                      paddingBottom: 8,
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-4">
            Infrastructure & Facilities
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Commercial Shops
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-chart-5" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalShops.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Institutions
                </CardTitle>
                <GraduationCap className="h-4 w-4 text-chart-6" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalInstitutions.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Waste Handled
                </CardTitle>
                <Scale className="h-4 w-4 text-chart-3" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalWasteHandled.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">
            Plastic Waste Processing
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Plastic Sold
                  </CardTitle>
                  <Leaf className="h-4 w-4 text-chart-2" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalPlasticSold.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    RDF/Cement Kilns
                  </CardTitle>
                  <Factory className="h-4 w-4 text-chart-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalPlasticSentToRDF.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Road Construction
                  </CardTitle>
                  <Truck className="h-4 w-4 text-chart-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalPlasticSentForRoad.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Other Waste
                  </CardTitle>
                  <Package className="h-4 w-4 text-chart-1" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalOtherWaste.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">
            Waste & Financial Summary
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Non-Biodegradable
                  </CardTitle>
                  <Trash className="h-4 w-4 text-chart-3" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalOtherNonBiodegradableWaste.toLocaleString()} kg
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₹{metrics.totalRevenue.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Profit/Loss
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={`text-2xl font-bold flex items-center gap-2 ${metrics.totalProfitLoss >= 0 ? "text-green-600" : "text-red-600"}`}
                >
                  {metrics.totalProfitLoss >= 0 ? (
                    <TrendingUp className="h-5 w-5" />
                  ) : (
                    <TrendingDown className="h-5 w-5" />
                  )}
                  {metrics.totalProfitLoss >= 0 ? "+" : ""}₹
                  {metrics.totalProfitLoss.toLocaleString()}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
