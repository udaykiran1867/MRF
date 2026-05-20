"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Recycle, Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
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
import { useAuthStore, useDataStore } from "@/lib/store";
const signupSchema = z
  .object({
    username: z.string().min(3, "Username must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
    role: z.enum(["gp", "mrf", "zp"]),
    talukId: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export default function SignupPage() {
  const router = useRouter();
  const { signup, isLoading } = useAuthStore();
  const { taluks, fetchTaluks } = useDataStore();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: "gp",
    },
  });
  const selectedRole = watch("role");
  useEffect(() => {
    if (taluks.length === 0) {
      fetchTaluks().catch(() => null);
    }
  }, [taluks.length, fetchTaluks]);
  const onSubmit = async (data) => {
    const result = await signup(data.username, data.password, data.role, {
      talukId: data.talukId,
    });
    if (result.success) {
      toast.success("User created successfully!");
      router.push("/login");
    } else {
      toast.error(result.error || "Failed to create user");
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-xl bg-primary/10">
              <Recycle className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">WMS</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Waste Management System
          </p>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span className="text-xs font-medium text-primary uppercase tracking-wider">
                Admin Only
              </span>
            </div>
            <CardTitle className="text-xl">Create User Account</CardTitle>
            <CardDescription>
              Zilla Panchayat administrators can create new user accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} suppressHydrationWarning>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="role">User Role</FieldLabel>
                  <Select
                    value={selectedRole}
                    onValueChange={(value) => setValue("role", value)}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gp">Grama Panchayat (GP)</SelectItem>
                      <SelectItem value="mrf">MRF Operator</SelectItem>
                      <SelectItem value="zp">Zilla Panchayat</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                {selectedRole !== "zp" && (
                  <Field>
                    <FieldLabel htmlFor="talukId">Assign to Taluk</FieldLabel>
                    <Select
                      onValueChange={(value) => setValue("talukId", value)}
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue placeholder="Select taluk" />
                      </SelectTrigger>
                      <SelectContent>
                        {taluks.map((taluk) => (
                          <SelectItem key={taluk.id} value={taluk.id}>
                            {taluk.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}

                <Field>
                  <FieldLabel htmlFor="username">Username</FieldLabel>
                  <Input
                    id="username"
                    type="text"
                    placeholder="Enter username"
                    {...register("username")}
                    className="bg-background"
                  />
                  {errors.username && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.username.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter password"
                      {...register("password")}
                      className="bg-background pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.password.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="confirmPassword">
                    Confirm Password
                  </FieldLabel>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Confirm password"
                    {...register("confirmPassword")}
                    className="bg-background"
                  />
                  {errors.confirmPassword && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </Field>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create User Account"
                  )}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
