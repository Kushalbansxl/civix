import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth/auth";

// Mounts every Better Auth endpoint under /api/auth/*
// (sign-up/email, sign-in/email, sign-out, get-session, …).
export const { GET, POST } = toNextJsHandler(auth);
