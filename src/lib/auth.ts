import { ObjectId } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { db, client } from "./mongodb";

const baseUrl = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL: baseUrl,
  secret: process.env.BETTER_AUTH_SECRET,

  database: mongodbAdapter(db, {
    client,
    usePlural: true, // users, sessions, accounts, verifications, jwks
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    autoSignIn: true,
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: true,
      },
      sellerStatus: {
        type: "string",
        required: false,
        input: true,
      },
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      address: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      profileImage: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      businessName: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      businessDescription: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      isBanned: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const incoming = user as Record<string, unknown>;
          const requestedRole = incoming.role;

          // Only "user" (Buy) and "seller" (Sell) may self-register. Admin accounts
          // can only be created via the seed script.
          if (requestedRole === "admin") {
            throw new APIError("BAD_REQUEST", {
              message: "Invalid role selection.",
            });
          }

          const role = requestedRole === "seller" ? "seller" : "user";

          return {
            data: {
              ...incoming,
              role,
              sellerStatus: role === "seller" ? "pending" : undefined,
              isBanned: false,
            },
          };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          // Banned members must never receive a new session (email/password
          // login, OAuth or any other sign-in path that creates a session).
          const rawUserId = (session as Record<string, unknown>).userId;
          if (typeof rawUserId !== "string" || !ObjectId.isValid(rawUserId)) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been banned and can no longer sign in.",
            });
          }
          // Sign-up creates the user and its first session inside one
          // transaction, so a brand-new user is not visible to this direct
          // lookup yet. Only an existing user flagged `isBanned` is refused;
          // `user.create.before` forces `isBanned: false` on every new account.
          const user = await db
            .collection("users")
            .findOne(
              { _id: new ObjectId(rawUserId) },
              { projection: { isBanned: 1 } }
            );
          if (user?.isBanned === true) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been banned and can no longer sign in.",
            });
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // Enforce the assignment's password policy on registration:
      // minimum 6 chars, at least one uppercase and one lowercase letter.
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body as { password?: unknown } | undefined;
        const password = typeof body?.password === "string" ? body.password : "";
        const valid = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/.test(password);
        if (!valid) {
          throw new APIError("BAD_REQUEST", {
            message:
              "Password must be at least 6 characters and include at least one uppercase and one lowercase letter.",
          });
        }
      }

      // Privilege escalation guard: role and sellerStatus are server-managed
      // fields. Sign-up may still choose "user" or "seller" (handled in the
      // database hook below), but profile updates must never change them.
      if (ctx.path === "/update-user") {
        const body = ctx.body as Record<string, unknown> | undefined;
        if (
          body &&
          typeof body === "object" &&
          (Object.prototype.hasOwnProperty.call(body, "role") ||
            Object.prototype.hasOwnProperty.call(body, "sellerStatus"))
        ) {
          throw new APIError("FORBIDDEN", {
            message: "You are not allowed to change your role or seller status.",
          });
        }
      }
    }),
  },

  plugins: [
    jwt({
      jwt: {
        issuer: baseUrl,
        audience: baseUrl,
        expirationTime: "1d",
        definePayload: ({ user }) => {
          const u = user as typeof user & {
            role?: string;
            sellerStatus?: string | null;
          };
          return {
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role ?? "user",
            sellerStatus: u.sellerStatus ?? null,
          };
        },
      },
    }),
  ],

  trustedOrigins: [baseUrl],
});

export type AuthSession = typeof auth.$Infer.Session;
