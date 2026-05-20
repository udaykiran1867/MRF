"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Calendar, Clock, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { useAuthStore, useDataStore } from "@/lib/store";
const scheduleSchema = z.object({
    date: z.string().min(1, "Please select a date"),
    time: z.string().min(1, "Please select a time"),
    vehicleId: z.string().min(1, "Please select a vehicle"),
});
export default function SchedulingPage() {
  const { user } = useAuthStore();
  const { mrfSetup, incomingRequests, mrfVehicles, updateRequestStatus, fetchIncomingRequests, fetchMRFSetupByUser } = useDataStore();
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (mrfSetup?.id) {
      fetchIncomingRequests(mrfSetup.id).catch(() => null);
      return;
    }

    if (user?.id) {
      fetchMRFSetupByUser(user.id)
        .then((setup) => {
          if (setup?.id) {
            return fetchIncomingRequests(setup.id);
          }
          return null;
        })
        .catch(() => null);
    }
  }, [mrfSetup?.id, user?.id, fetchIncomingRequests, fetchMRFSetupByUser]);

    const acceptedRequests = incomingRequests.filter((r) => r.status === "accepted");
    const scheduledRequests = incomingRequests.filter((r) => r.status === "scheduled");
    const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting }, } = useForm({
        resolver: zodResolver(scheduleSchema),
        defaultValues: {
            date: new Date().toISOString().split("T")[0],
        },
    });
    const openScheduleDialog = (request) => {
        setSelectedRequest(request);
        setIsOpen(true);
    };
    const onSubmit = async (data) => {
        if (!selectedRequest)
            return;
        await new Promise((resolve) => setTimeout(resolve, 500));
        updateRequestStatus(selectedRequest.id, "scheduled", {
            date: data.date,
            time: data.time,
            vehicleId: data.vehicleId,
        });
        toast.success("Pickup scheduled successfully!");
        reset();
        setIsOpen(false);
        setSelectedRequest(null);
    };
    return (<div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Scheduling</h1>
        <p className="text-muted-foreground">
          Schedule pickups for accepted requests
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Awaiting Schedule</p>
                <p className="text-2xl font-bold">{acceptedRequests.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-warning/10">
                <Clock className="h-5 w-5 text-warning"/>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Scheduled</p>
                <p className="text-2xl font-bold">{scheduledRequests.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-primary/10">
                <Calendar className="h-5 w-5 text-primary"/>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {acceptedRequests.length > 0 && (<Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-warning"/>
              Awaiting Schedule
            </CardTitle>
            <CardDescription>
              Accepted requests that need to be scheduled
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GP Name</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Accepted On</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {acceptedRequests.map((request) => (<TableRow key={request.id}>
                    <TableCell className="font-medium">{request.gpName}</TableCell>
                    <TableCell>{request.quantity} kg</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => openScheduleDialog(request)}>
                        <Calendar className="mr-1 h-4 w-4"/>
                        Schedule
                      </Button>
                    </TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>)}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary"/>
            Scheduled Pickups
          </CardTitle>
          <CardDescription>
            Upcoming scheduled waste pickups
          </CardDescription>
        </CardHeader>
        <CardContent>
          {scheduledRequests.length === 0 ? (<Empty icon={Calendar} title="No scheduled pickups" description="Schedule pickups from accepted requests"/>) : (<Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GP Name</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scheduledRequests.map((request) => {
                const vehicle = mrfVehicles.find((v) => v.id === request.vehicleId);
                return (<TableRow key={request.id}>
                      <TableCell className="font-medium">{request.gpName}</TableCell>
                      <TableCell>{request.quantity} kg</TableCell>
                      <TableCell>
                        {request.scheduledDate && new Date(request.scheduledDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{request.scheduledTime}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {vehicle?.registrationNumber || request.vehicleId}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {request.status}
                        </Badge>
                      </TableCell>
                    </TableRow>);
            })}
              </TableBody>
            </Table>)}
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Pickup</DialogTitle>
            <DialogDescription>
              {selectedRequest && (<>Schedule pickup for {selectedRequest.gpName} ({selectedRequest.quantity} kg)</>)}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="rounded-lg border border-border/50 bg-muted/30 p-4 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Assigned Operator</p>
                  <p className="font-medium text-foreground">
                    {selectedRequest.mrfOperatorName || "Unassigned"}
                  </p>
                  {selectedRequest.mrfName && (
                    <p className="text-xs text-muted-foreground">{selectedRequest.mrfName}</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground">Request ID</p>
                  <p className="font-mono text-foreground">{selectedRequest.id}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">GP Name</p>
                  <p className="font-medium text-foreground">{selectedRequest.gpName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Quantity</p>
                  <p className="font-medium text-foreground">{selectedRequest.quantity} kg</p>
                </div>
              </div>
              {selectedRequest.description && (
                <div className="mt-3 border-t border-border/50 pt-3">
                  <p className="text-muted-foreground">Description</p>
                  <p className="mt-1 text-foreground">{selectedRequest.description}</p>
                </div>
              )}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="date">Pickup Date</FieldLabel>
                <Input id="date" type="date" {...register("date")} className="bg-background"/>
                {errors.date && (<p className="text-sm text-destructive mt-1">{errors.date.message}</p>)}
              </Field>

              <Field>
                <FieldLabel htmlFor="time">Pickup Time</FieldLabel>
                <Input id="time" type="time" {...register("time")} className="bg-background"/>
                {errors.time && (<p className="text-sm text-destructive mt-1">{errors.time.message}</p>)}
              </Field>

              <Field>
                <FieldLabel htmlFor="vehicleId">Assign Vehicle</FieldLabel>
                <Select onValueChange={(value) => setValue("vehicleId", value)}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select vehicle"/>
                  </SelectTrigger>
                  <SelectContent>
                    {mrfVehicles.length === 0 ? (<SelectItem value="no-vehicles" disabled>
                        No vehicles available
                      </SelectItem>) : (mrfVehicles.map((vehicle) => (<SelectItem key={vehicle.id} value={vehicle.id}>
                          <span className="flex items-center gap-2">
                            <Truck className="h-4 w-4"/>
                            {vehicle.registrationNumber} ({vehicle.vehicleType})
                          </span>
                        </SelectItem>)))}
                  </SelectContent>
                </Select>
                {errors.vehicleId && (<p className="text-sm text-destructive mt-1">{errors.vehicleId.message}</p>)}
              </Field>

              <Button type="submit" className="w-full" disabled={isSubmitting || mrfVehicles.length === 0}>
                {isSubmitting ? (<>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                    Scheduling...
                  </>) : ("Schedule Pickup")}
              </Button>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </div>);
}
