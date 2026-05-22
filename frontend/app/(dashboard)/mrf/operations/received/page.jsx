"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Scale, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Empty } from "@/components/ui/empty";
import { useAuthStore, useDataStore } from "@/lib/store";
const receivedSchema = z.object({
  requestId: z.string().min(1, "Please select a request"),
  weighbridgeWeight: z.coerce.number().min(1, "Weight must be at least 1 kg"),
});
export default function WasteReceivedPage() {
  const { user } = useAuthStore();
  const {
    incomingRequests,
    wasteReceived,
    addWasteReceived,
    updateRequestStatus,
    mrfSetup,
    fetchIncomingRequests,
    fetchMRFSetupByUser,
    fetchWasteReceived,
  } = useDataStore();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (mrfSetup?.id) {
      fetchIncomingRequests(mrfSetup.id).catch(() => null);
      fetchWasteReceived(mrfSetup.id).catch(() => null);
      return;
    }

    if (user?.id) {
      fetchMRFSetupByUser(user.id)
        .then((setup) => {
          if (setup?.id) {
            return Promise.all([
              fetchIncomingRequests(setup.id),
              fetchWasteReceived(setup.id),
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
  ]);

  const scheduledRequests = incomingRequests.filter(
    (r) => r.status === "scheduled",
  );
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(receivedSchema),
  });
  const onSubmit = async (data) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const request = incomingRequests.find((r) => r.id === data.requestId);
    addWasteReceived({
      id: `wr-${Date.now()}`,
      mrfId: mrfSetup?.id || "",
      requestId: data.requestId,
      gpId: request?.gpId || "",
      gpName: request?.gpName || "",
      mrfOperatorName: request?.mrfOperatorName || "",
      requestedQuantity: request?.quantity || 0,
      requestDescription: request?.description || "",
      weighbridgeWeight: data.weighbridgeWeight,
      receivedDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    updateRequestStatus(data.requestId, "completed");
    toast.success("Waste received recorded successfully!");
    reset();
    setIsOpen(false);
  };
  const totalReceived = wasteReceived.reduce(
    (acc, w) => acc + w.weighbridgeWeight,
    0,
  );
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Waste Received</h1>
          <p className="text-muted-foreground">
            Record weighbridge entries for received waste
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button disabled={scheduledRequests.length === 0}>
              <Scale className="mr-2 h-4 w-4" />
              Record Entry
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Weighbridge Entry</DialogTitle>
              <DialogDescription>
                Enter the weighbridge weight for received waste
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="requestId">Select Request</FieldLabel>
                  <Select
                    onValueChange={(value) => setValue("requestId", value)}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select scheduled request" />
                    </SelectTrigger>
                    <SelectContent>
                      {scheduledRequests.map((request) => (
                        <SelectItem key={request.id} value={request.id}>
                          {request.gpName} - {request.quantity} kg
                          {request.mrfOperatorName
                            ? ` | ${request.mrfOperatorName}`
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.requestId && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.requestId.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="weighbridgeWeight">
                    Weighbridge Weight (kg)
                  </FieldLabel>
                  <Input
                    id="weighbridgeWeight"
                    type="number"
                    step="0.1"
                    placeholder="Enter actual weight"
                    {...register("weighbridgeWeight")}
                    className="bg-background"
                  />
                  {errors.weighbridgeWeight && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.weighbridgeWeight.message}
                    </p>
                  )}
                </Field>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Recording...
                    </>
                  ) : (
                    "Record Entry"
                  )}
                </Button>
              </FieldGroup>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Received</p>
                <p className="text-2xl font-bold">
                  {totalReceived.toLocaleString()} kg
                </p>
              </div>
              <div className="p-2 rounded-lg bg-primary/10">
                <Scale className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Entries</p>
                <p className="text-2xl font-bold">{wasteReceived.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Package className="h-5 w-5 text-chart-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Received Entries</CardTitle>
          <CardDescription>
            Weighbridge entries for all received waste
          </CardDescription>
        </CardHeader>
        <CardContent>
          {wasteReceived.length === 0 ? (
            <Empty
              icon={Scale}
              title="No entries yet"
              description="Record weighbridge entries for received waste"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GP Name</TableHead>
                  <TableHead>Assigned Operator</TableHead>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Requested Qty</TableHead>
                  <TableHead>Weighbridge Weight</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Received Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wasteReceived.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {entry.gpName}
                    </TableCell>
                    <TableCell>{entry.mrfOperatorName || "-"}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {entry.requestId}
                    </TableCell>
                    <TableCell>
                      {entry.requestedQuantity
                        ? `${entry.requestedQuantity} kg`
                        : "-"}
                    </TableCell>
                    <TableCell>{entry.weighbridgeWeight} kg</TableCell>
                    <TableCell
                      className="max-w-xs truncate"
                      title={entry.requestDescription || ""}
                    >
                      {entry.requestDescription || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(entry.receivedDate).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
