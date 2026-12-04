export type Role = "admin" | "friend";
export type AccessLevel = "public" | "friend" | "admin";

export interface Session {
  id: string;
  role: Role;
}

declare module "fastify" {
  interface FastifyRequest {
    access?: Session | null;
  }
}
