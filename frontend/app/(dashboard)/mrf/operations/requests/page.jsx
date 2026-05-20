"use client";
import { useEffect } from "react";
import { Package, Check, X, Clock, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { useAuthStore, useDataStore } from "@/lib/store";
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
export default function MRFRequestsPage() {
  const { user } = useAuthStore();
  const { mrfSetup, incomingRequests, updateRequestStatus, fetchIncomingRequests, fetchMRFSetupByUser } = useDataStore();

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

    const handleAccept = (id) => {
        updateRequestStatus(id, "accepted");
        toast.success("Request accepted!");
    };
    const handleReject = (id) => {
        updateRequestStatus(id, "rejected");
        toast.info("Request rejected");
    };
    const pendingRequests = incomingRequests.filter((r) => r.status === "pending");
    const otherRequests = incomingRequests.filter((r) => r.status !== "pending");
    return (<div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Incoming Requests</h1>
        <p className="text-muted-foreground">
          Manage waste pickup requests from Grama Panchayats
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{pendingRequests.length}</p>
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
                <p className="text-sm text-muted-foreground">Accepted</p>
                <p className="text-2xl font-bold">
                  {incomingRequests.filter((r) => r.status === "accepted" || r.status === "scheduled").length}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-accent/10">
                <CheckCircle className="h-5 w-5 text-accent"/>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold">
                  {incomingRequests.filter((r) => r.status === "rejected").length}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-destructive/10">
                <XCircle className="h-5 w-5 text-destructive"/>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {pendingRequests.length > 0 && (<Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-warning"/>
              Pending Requests
            </CardTitle>
            <CardDescription>
              Requests awaiting your action
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GP Name</TableHead>
                  <TableHead>Assigned Operator</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Requested On</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map((request) => (<TableRow key={request.id}>
                    <TableCell className="font-medium">{request.gpName}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">
                          {request.mrfOperatorName || "Unassigned"}
                        </span>
                        {request.mrfName && (
                          <span className="text-xs text-muted-foreground">{request.mrfName}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{request.quantity} kg</TableCell>
                    <TableCell className="max-w-xs truncate" title={request.description || ""}>
                      {request.description || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="default" onClick={() => handleAccept(request.id)}>
                          <Check className="mr-1 h-4 w-4"/>
                          Accept
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleReject(request.id)}>
                          <X className="mr-1 h-4 w-4"/>
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>)}

      <Card>
        <CardHeader>
          <CardTitle>All Requests</CardTitle>
          <CardDescription>
            Complete request history
          </CardDescription>
        </CardHeader>
        <CardContent>
          {incomingRequests.length === 0 ? (<Empty icon={Package} title="No requests yet" description="Incoming requests from GPs will appear here"/>) : (<Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>GP Name</TableHead>
                  <TableHead>Assigned Operator</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Scheduled</TableHead>
                  <TableHead>Requested On</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incomingRequests.map((request) => (<TableRow key={request.id}>
                    <TableCell className="font-mono text-sm">
                      {request.id}
                    </TableCell>
                    <TableCell className="font-medium">{request.gpName}</TableCell>
                    <TableCell>{request.mrfOperatorName || "-"}</TableCell>
                    <TableCell>{request.quantity} kg</TableCell>
                    <TableCell className="max-w-xs truncate" title={request.description || ""}>
                      {request.description || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(request.status)} className="capitalize">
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
                  </TableRow>))}
              </TableBody>
            </Table>)}
        </CardContent>
      </Card>
    </div>);
}
