"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Map, ArrowRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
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
import { useDataStore } from "@/lib/store";

export default function GPMRFMappingPage() {
  const {
    gpMrfMappings,
    addGPMRFMapping,
    deleteGPMRFMapping,
    fetchGPMRFMappings,
    gps,
    mrfs,
    fetchGPs,
    fetchMRFs,
  } = useDataStore();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedGP, setSelectedGP] = useState("");
  const [selectedMRF, setSelectedMRF] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([fetchGPs(), fetchMRFs(), fetchGPMRFMappings()]);
      } catch (error) {
        toast.error(error?.message || "Failed to load mapping data");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [fetchGPs, fetchMRFs, fetchGPMRFMappings]);

  const onSubmit = async () => {
    if (!selectedGP || !selectedMRF) {
      toast.error("Please select both GP and MRF");
      return;
    }

    try {
      setIsSubmitting(true);
      await addGPMRFMapping({
        gpId: selectedGP,
        mrfId: selectedMRF,
        createdAt: new Date().toISOString(),
      });
      toast.success("GP-MRF mapping created successfully!");
      setSelectedGP("");
      setSelectedMRF("");
      setIsOpen(false);
    } catch (error) {
      toast.error(error?.message || "Failed to create mapping");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDeleteMapping = async (mappingId) => {
    try {
      await deleteGPMRFMapping(mappingId);
      toast.success("Mapping deleted successfully!");
    } catch (error) {
      toast.error(error?.message || "Failed to delete mapping");
    }
  };

  const mappedGPIds = gpMrfMappings.map((m) => m.gpId);
  const unmappedGPs = gps.filter((gp) => !mappedGPIds.includes(gp.id));

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">GP-MRF Mapping</h1>
          <p className="text-muted-foreground">
            Assign each Grama Panchayat to a Material Recovery Facility
          </p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button disabled={unmappedGPs.length === 0 || mrfs.length === 0}>
              <Plus className="mr-2 h-4 w-4" />
              Add Mapping
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create GP-MRF Mapping</DialogTitle>
              <DialogDescription>
                Assign a Grama Panchayat to a Material Recovery Facility
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="gpId">Select Grama Panchayat</FieldLabel>
                  <Select value={selectedGP} onValueChange={setSelectedGP}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select GP" />
                    </SelectTrigger>
                    <SelectContent>
                      {unmappedGPs.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground">
                          No unmapped GPs available
                        </div>
                      ) : (
                        unmappedGPs.map((gp) => (
                          <SelectItem key={gp.id} value={gp.id}>
                            {gp.gp_name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </Field>

                <div className="flex items-center justify-center py-2">
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                </div>

                <Field>
                  <FieldLabel htmlFor="mrfId">Select MRF</FieldLabel>
                  <Select value={selectedMRF} onValueChange={setSelectedMRF}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select MRF" />
                    </SelectTrigger>
                    <SelectContent>
                      {mrfs.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground">
                          No MRFs available
                        </div>
                      ) : (
                        mrfs.map((mrf) => (
                          <SelectItem key={mrf.id} value={mrf.id}>
                            {mrf.mrf_name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </Field>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || !selectedGP || !selectedMRF}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Mapping"
                  )}
                </Button>
              </FieldGroup>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total GPs</p>
                <p className="text-2xl font-bold">{gps.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Mapped</p>
                <p className="text-2xl font-bold">{gpMrfMappings.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Unmapped</p>
                <p className="text-2xl font-bold">{unmappedGPs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Mappings</CardTitle>
          <CardDescription>All GP to MRF assignments</CardDescription>
        </CardHeader>
        <CardContent>
          {gpMrfMappings.length === 0 ? (
            <Empty
              icon={Map}
              title="No mappings yet"
              description="Create your first GP-MRF mapping"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grama Panchayat</TableHead>
                  <TableHead className="text-center">
                    <ArrowRight className="mx-auto h-4 w-4" />
                  </TableHead>
                  <TableHead>Material Recovery Facility</TableHead>
                  <TableHead>Created On</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gpMrfMappings.map((mapping) => (
                  <TableRow key={mapping.id}>
                    <TableCell className="font-medium">
                      {mapping.gpName}
                    </TableCell>
                    <TableCell className="text-center">
                      <ArrowRight className="mx-auto h-4 w-4 text-muted-foreground" />
                    </TableCell>
                    <TableCell className="font-medium">
                      {mapping.mrfName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(mapping.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteMapping(mapping.id)}
                        aria-label="Delete mapping"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
