"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, Package, Clock, CheckCircle, XCircle, Calendar, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useDataStore } from "@/lib/store";
const requestSchema = z.object({
    quantity: z.coerce.number().min(1, "Quantity must be at least 1 kg"),
  mrfOperatorId: z.string().min(1, "Please select an MRF operator"),
  description: z.string().trim().min(3, "Description must be at least 3 characters"),
});
function getStatusIcon(status) {
    switch (status) {
        case "pending":
            return <Clock className="h-4 w-4"/>;
        case "accepted":
        case "completed":
            return <CheckCircle className="h-4 w-4"/>;
        case "rejected":
            return <XCircle className="h-4 w-4"/>;
        case "scheduled":
            return <Calendar className="h-4 w-4"/>;
        default:
            return <Clock className="h-4 w-4"/>;
    }
}
function getStatusBadgeVariant(status) {
    switch (status) {
        case "pending":
            return "secondary";
        case "accepted":
            return "default";
        case "rejected":
            return "destructive";
        case "scheduled":
            return "outline";
        case "completed":
            return "default";
        default:
            return "secondary";
    }
}
export default function RequestsPage() {
  const { wasteRequests, addWasteRequest, fetchWasteRequests, deleteWasteRequest, fetchGPMrfOperators, mrfOperators, gpSetup } = useDataStore();
    const [isOpen, setIsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
    const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting }, } = useForm({
        resolver: zodResolver(requestSchema),
    });

  useEffect(() => {
    if (gpSetup?.id) {
      fetchWasteRequests(gpSetup.id).catch(() => null);
      fetchGPMrfOperators(gpSetup.id).catch(() => null);
    }
  }, [gpSetup?.id, fetchWasteRequests, fetchGPMrfOperators]);

    const onSubmit = async (data) => {
      try {
        const selectedOperator = mrfOperators.find((operator) => operator.id === data.mrfOperatorId);
        if (!selectedOperator) {
          toast.error("Please select a valid MRF operator");
          return;
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
        await addWasteRequest({
          id: `req-${Date.now()}`,
          gpId: gpSetup?.id || "",
          gpName: gpSetup?.gpName || "Unknown GP",
          mrfId: selectedOperator.mrfId,
          mrfOperatorId: selectedOperator.id,
          mrfOperatorName: selectedOperator.operatorName || selectedOperator.username,
          description: data.description,
          quantity: data.quantity,
          status: "pending",
          createdAt: new Date().toISOString(),
        });
        toast.success("Request submitted successfully!");
        reset();
        setIsOpen(false);
      } catch (error) {
        toast.error(error?.message || "Failed to submit request");
      }
    };

  const confirmDelete = async () => {
      if (!deleteTarget) return;
      try {
        await deleteWasteRequest(deleteTarget.id);
        toast.success("Request deleted successfully!");
        setDeleteTarget(null);
      } catch (error) {
        toast.error(error?.message || "Failed to delete request");
      }
  };
    const pendingCount = wasteRequests.filter((r) => r.status === "pending").length;
    const acceptedCount = wasteRequests.filter((r) => r.status === "accepted" || r.status === "scheduled").length;
    return (<div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Request Management</h1>
          <p className="text-muted-foreground">
            Raise and track waste pickup requests to MRF
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4"/>
              Raise Request
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Pickup Request</DialogTitle>
              <DialogDescription>
                Request waste pickup from any MRF operator in your selected taluk
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="mrfOperatorId">MRF Operator</FieldLabel>
                  <Select onValueChange={(value) => setValue("mrfOperatorId", value)}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select operator from this taluk"/>
                    </SelectTrigger>
                    <SelectContent>
                      {mrfOperators.length === 0 ? (<SelectItem value="no-operators" disabled>
                          No MRF operators available in this taluk
                        </SelectItem>) : (mrfOperators.map((operator) => (<SelectItem key={operator.id} value={operator.id}>
                          {operator.operatorName || operator.username}
                          {operator.mrfName ? ` - ${operator.mrfName}` : ""}
                        </SelectItem>)))}
                    </SelectContent>
                  </Select>
                  {errors.mrfOperatorId && (<p className="text-sm text-destructive mt-1">{errors.mrfOperatorId.message}</p>)}
                </Field>

                <Field>
                  <FieldLabel htmlFor="quantity">Waste Quantity (kg)</FieldLabel>
                  <Input id="quantity" type="number" placeholder="Enter quantity in kg" {...register("quantity")} className="bg-background"/>
                  {errors.quantity && (<p className="text-sm text-destructive mt-1">{errors.quantity.message}</p>)}
                </Field>

                <Field>
                  <FieldLabel htmlFor="description">Description</FieldLabel>
                  <Textarea id="description" placeholder="Add request details" {...register("description")} className="bg-background" rows={3}/>
                  {errors.description && (<p className="text-sm text-destructive mt-1">{errors.description.message}</p>)}
                </Field>

                <Button type="submit" className="w-full" disabled={isSubmitting || mrfOperators.length === 0}>
                  {isSubmitting ? (<>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                      Submitting...
                    </>) : ("Submit Request")}
                </Button>
              </FieldGroup>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Requests</p>
                <p className="text-2xl font-bold">{wasteRequests.length}</p>
              </div>
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="h-5 w-5 text-primary"/>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{pendingCount}</p>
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
                <p className="text-sm text-muted-foreground">Accepted/Scheduled</p>
                <p className="text-2xl font-bold">{acceptedCount}</p>
              </div>
              <div className="p-2 rounded-lg bg-accent/10">
                <CheckCircle className="h-5 w-5 text-accent"/>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request History</CardTitle>
          <CardDescription>
            All waste pickup requests and their current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {wasteRequests.length === 0 ? (<Empty icon={Package} title="No requests yet" description="Raise your first pickup request"/>) : (<Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Assigned Operator</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Scheduled</TableHead>
                  <TableHead>Requested On</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wasteRequests.map((request) => (<TableRow key={request.id}>
                    <TableCell className="font-mono text-sm">
                      {request.id}
                    </TableCell>
                    <TableCell className="font-medium">
                      {request.mrfOperatorName || "-"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {request.quantity} kg
                    </TableCell>
                    <TableCell className="max-w-xs truncate" title={request.description || ""}>
                      {request.description || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(request.status)} className="gap-1 capitalize">
                        {getStatusIcon(request.status)}
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {request.scheduledDate ? (<span className="text-sm">
                          {new Date(request.scheduledDate).toLocaleDateString()}
                          {request.scheduledTime && ` at ${request.scheduledTime}`}
                        </span>) : (<span className="text-muted-foreground">-</span>)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteTarget(request)}>
                        <Trash2 className="h-4 w-4"/>
                      </Button>
                    </TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>)}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this request? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>);
}
