import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { request } from "@/lib/api";

const sessionSchema = z.object({ ok: z.literal(true), role: z.enum(["admin", "friend"]), whatsappConnected: z.boolean() });
const okSchema = z.object({ ok: z.literal(true) });
export type Session = z.infer<typeof sessionSchema>;

const key = ["session"] as const;

export function useSession() {
  return useQuery({ queryKey: key, queryFn: ({ signal }) => request("/auth/me", sessionSchema, { signal }), refetchInterval: 15_000 });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => request("/auth/login", okSchema.extend({ role: z.literal("admin") }), { json: { password } }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => request("/auth/logout", okSchema, { method: "POST" }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}
