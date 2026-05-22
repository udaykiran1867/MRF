"use client";
import { useEffect } from "react";
import { Package, Truck, DollarSign, TrendingUp, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuthStore, useDataStore } from "@/lib/store";
export default function MRFDashboard() {
  const { user } = useAuthStore();
  const {
    mrfSetup,
    mrfVehicles,
    incomingRequests,
    wasteReceived,
    financialEntries,
    fetchIncomingRequests,
    fetchMRFSetupByUser,
    fetchWasteReceived,
    fetchFinancialEntries,
  } = useDataStore();

  useEffect(() => {
    if (mrfSetup?.id) {
      fetchIncomingRequests(mrfSetup.id).catch(() => null);
      fetchWasteReceived(mrfSetup.id).catch(() => null);
      fetchFinancialEntries(mrfSetup.id).catch(() => null);
      return;
    }

    if (user?.id) {
      fetchMRFSetupByUser(user.id)
        .then((setup) => {
          if (setup?.id) {
            return Promise.all([
              fetchIncomingRequests(setup.id),
              fetchWasteReceived(setup.id),
              fetchFinancialEntries(setup.id),
            ]);
          }
          return null;
        })
        .catch(() => null);
    }
  }, [
    mrfSetup?.id,
    user?.id,
    fetchIncomingRequests,
    fetchMRFSetupByUser,
    fetchWasteReceived,
    fetchFinancialEntries,
  ]);

  const pendingRequests = incomingRequests.filter(
    (r) => r.status === "pending",
  ).length;
  const scheduledRequests = incomingRequests.filter(
    (r) => r.status === "scheduled",
  ).length;
  const totalReceived = wasteReceived.reduce(
    (acc, w) => acc + w.weighbridgeWeight,
    0,
  );
  const totalRevenue = financialEntries.reduce(
    (acc, f) => acc + f.totalRevenue,
    0,
  );
  const stats = [
    {
      title: "Pending Requests",
      value: pendingRequests,
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      title: "Scheduled Pickups",
      value: scheduledRequests,
      icon: Package,
      color: "text-chart-1",
      bgColor: "bg-chart-1/10",
    },
    {
      title: "Vehicles",
      value: mrfVehicles.length,
      icon: Truck,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      title: "Total Waste Received",
      value: `${totalReceived.toLocaleString()} kg`,
      icon: TrendingUp,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-foreground">
          MRF Operator Dashboard
        </h1>
        <p className="text-muted-foreground">
          {mrfSetup
            ? `Welcome to ${mrfSetup.mrfName}`
            : "Complete your MRF setup to get started"}
        </p>
      </div>

      {!mrfSetup?.isComplete && (
        <Card className="border-warning bg-warning/5">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-warning-foreground">
                Setup Incomplete
              </p>
              <p className="text-sm text-muted-foreground">
                Complete the one-time setup to enable daily operations
              </p>
            </div>
            <Button asChild>
              <Link href="/mrf/setup">Complete Setup</Link>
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

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Incoming Requests</CardTitle>
                <CardDescription>
                  Recent waste pickup requests from GPs
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/mrf/operations/requests">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {incomingRequests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Package className="h-10 w-10 text-muted-foreground/50 mb-2" />
                <p className="text-muted-foreground">No requests yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomingRequests.slice(0, 5).map((request) => (
                  <div
                    key={request.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-sm">{request.gpName}</p>
                      <p className="text-xs text-muted-foreground">
                        {request.quantity} kg
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {request.mrfOperatorName
                          ? `Operator: ${request.mrfOperatorName}`
                          : "Operator: -"}
                      </p>
                      {request.description && (
                        <p
                          className="max-w-xs truncate text-xs text-muted-foreground"
                          title={request.description}
                        >
                          {request.description}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        request.status === "pending"
                          ? "secondary"
                          : request.status === "rejected"
                            ? "destructive"
                            : "default"
                      }
                      className="capitalize"
                    >
                      {request.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Financial Summary</CardTitle>
                <CardDescription>Revenue and profit overview</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/mrf/operations/financials">Details</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Total Revenue</p>
                    <p className="text-sm text-muted-foreground">This month</p>
                  </div>
                </div>
                <p className="text-xl font-bold">
                  ₹{totalRevenue.toLocaleString()}
                </p>
              </div>

              {financialEntries.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    Recent Entries
                  </p>
                  {financialEntries
                    .slice(-3)
                    .reverse()
                    .map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between p-2 rounded border border-border/50"
                      >
                        <span className="text-sm">
                          {new Date(entry.date).toLocaleDateString()}
                        </span>
                        <span
                          className={`text-sm font-medium ${entry.profitLoss >= 0 ? "text-accent" : "text-destructive"}`}
                        >
                          {entry.profitLoss >= 0 ? "+" : ""}₹
                          {entry.profitLoss.toLocaleString()}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
