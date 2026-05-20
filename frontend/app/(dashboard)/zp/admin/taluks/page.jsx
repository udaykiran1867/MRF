"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus } from "lucide-react";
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
import { useDataStore } from "@/lib/store";

const talukSchema = z.object({
  talukName: z.string().min(2, "Taluk name is required"),
});

export default function TalukManagementPage() {
  const { taluks, createTaluk, fetchTaluks } = useDataStore();
  const [isOpen, setIsOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(talukSchema),
  });

  useEffect(() => {
    if (taluks.length === 0) {
      fetchTaluks().catch(() => null);
    }
  }, [fetchTaluks, taluks.length]);

  const onSubmit = async (data) => {
    const result = await createTaluk({
      talukName: data.talukName,
      createdAt: new Date().toISOString(),
    });
    if (result) {
      toast.success("Taluk created successfully!");
      reset();
      setIsOpen(false);
      await fetchTaluks();
    } else {
      toast.error("Failed to create taluk");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Taluk Management
          </h1>
          <p className="text-muted-foreground">
            Create taluks for Zilla Panchayat administration
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Taluk
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Taluk</DialogTitle>
              <DialogDescription>
                Add a taluk name for the Zilla Panchayat
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="talukName">Taluk Name</FieldLabel>
                  <Input
                    id="talukName"
                    placeholder="Enter taluk name"
                    {...register("talukName")}
                    className="bg-background"
                  />
                  {errors.talukName && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.talukName.message}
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
                      Saving...
                    </>
                  ) : (
                    "Create Taluk"
                  )}
                </Button>
              </FieldGroup>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Created Taluks</CardTitle>
          <CardDescription>
            All taluks created by Zilla Panchayat
          </CardDescription>
        </CardHeader>
        <CardContent>
          {taluks.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No taluks created yet. Click "Create Taluk" to add one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Taluk Name</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taluks.map((taluk) => (
                  <TableRow key={taluk.id}>
                    <TableCell className="font-medium">
                      {taluk.taluk_name || taluk.name}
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
