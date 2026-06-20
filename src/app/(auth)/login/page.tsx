"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password required"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setError(null);
    const result = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password");
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#167f78] flex items-center justify-center text-white">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#17212b]">Mahareka Process Tracker</h1>
            <p className="text-sm text-[#667482] mt-1">Sign in to your workspace</p>
          </div>
        </div>

        <Card className="shadow-lg border-[#d9e1e7]">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Sign In</CardTitle>
            <CardDescription>Enter your credentials to access the dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@mahareka.com"
                  autoComplete="email"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-red-500">{errors.password.message}</p>
                )}
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-[#167f78] hover:bg-[#0d5f59] text-white"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="rounded-lg border border-[#d9e1e7] bg-white p-4 text-sm">
          <p className="font-semibold text-[#17212b] mb-2">Demo Credentials</p>
          <div className="space-y-1 text-[#667482] text-xs">
            <div className="flex justify-between">
              <span>Admin:</span>
              <span className="font-mono">admin@mahareka.com / admin123</span>
            </div>
            <div className="flex justify-between">
              <span>Director:</span>
              <span className="font-mono">director@mahareka.com / admin123</span>
            </div>
            <div className="flex justify-between">
              <span>Sales Lead:</span>
              <span className="font-mono">sales.lead@mahareka.com / user123</span>
            </div>
            <div className="flex justify-between">
              <span>Design Lead:</span>
              <span className="font-mono">design.lead@mahareka.com / user123</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
