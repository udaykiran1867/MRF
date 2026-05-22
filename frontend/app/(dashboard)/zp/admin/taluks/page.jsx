"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Edit2, Loader2, Plus, Trash2 } from "lucide-react";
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
  const { taluks, createTaluk, updateTaluk, deleteTaluk, fetchTaluks } =
    useDataStore();
  const [isOpen, setIsOpen] = useState(false);
  const [editingTaluk, setEditingTaluk] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(talukSchema),
  });

  useEffect(() => {
    if (taluks.length === 0) {
      fetchTaluks().catch(() => null);
    }
  }, [fetchTaluks, taluks.length]);

  useEffect(() => {
    if (editingTaluk) {
      setValue("talukName", editingTaluk.taluk_name || editingTaluk.name || "");
    }
  }, [editingTaluk, setValue]);

  const closeDialog = () => {
    setIsOpen(false);
    setEditingTaluk(null);
    reset();
  };

  const openCreateDialog = () => {
    setEditingTaluk(null);
    reset({ talukName: "" });
    setIsOpen(true);
  };

  const openEditDialog = (taluk) => {
    setEditingTaluk(taluk);
    setValue("talukName", taluk.taluk_name || taluk.name || "");
    setIsOpen(true);
  };

  const onSubmit = async (data) => {
    const payload = {
      talukName: data.talukName,
    };
    const result = editingTaluk
      ? await updateTaluk(editingTaluk.id, payload)
      : await createTaluk({
          ...payload,
          createdAt: new Date().toISOString(),
        });
    if (result) {
      toast.success(
        editingTaluk
          ? "Taluk updated successfully!"
          : "Taluk created successfully!",
      );
      closeDialog();
      await fetchTaluks();
    } else {
      toast.error(
        editingTaluk ? "Failed to update taluk" : "Failed to create taluk",
      );
    }
  };

  const handleDelete = async (taluk) => {
    const confirmed = window.confirm(
      `Delete taluk \"${taluk.taluk_name || taluk.name}\"?`,
    );
    if (!confirmed) return;

    const deleted = await deleteTaluk(taluk.id);
    if (deleted) {
      toast.success("Taluk deleted successfully!");
    } else {
      toast.error("Failed to delete taluk");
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
        <Dialog
          open={isOpen}
          onOpenChange={(open) => (open ? setIsOpen(true) : closeDialog())}
        >
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Create Taluk
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTaluk ? "Edit Taluk" : "Create New Taluk"}
              </DialogTitle>
              <DialogDescription>
                {editingTaluk
                  ? "Update the taluk name for the Zilla Panchayat"
                  : "Add a taluk name for the Zilla Panchayat"}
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
                      {editingTaluk ? "Updating..." : "Saving..."}
                    </>
                  ) : editingTaluk ? (
                    "Update Taluk"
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
                  <TableHead className="w-[160px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taluks.map((taluk) => (
                  <TableRow key={taluk.id}>
                    <TableCell className="font-medium">
                      {taluk.taluk_name || taluk.name}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="text-secondary-foreground hover:text-secondary-foreground"
                          onClick={() => openEditDialog(taluk)}
                        >
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(taluk)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </Button>
                      </div>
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
