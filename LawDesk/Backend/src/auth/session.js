import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const jwtSecret = process.env.AUTH_JWT_SECRET?.trim();

if (Buffer.byteLength(jwtSecret ?? "", "utf8") < 32) {
  throw new Error("AUTH_JWT_SECRET must contain at least 32 bytes.");
}

export const SESSION_COOKIE_NAME =
  process.env.SESSION_COOKIE_NAME || "lawdesk_session";
const SESSION_DURATION_SECONDS =
  Number(process.env.SESSION_DURATION_SECONDS) || 8 * 60 * 60;

const cookieOptions = Object.freeze({
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax",
  path: "/",
});

export function createSessionToken(userId) {
  return jwt.sign({}, jwtSecret, {
    subject: userId,
    expiresIn: SESSION_DURATION_SECONDS,
    issuer: "lawdesk-api",
    audience: "lawdesk-frontend",
  });
}

export function verifySessionToken(token) {
  try {
    return jwt.verify(token, jwtSecret, {
      issuer: "lawdesk-api",  // Ensures the token was actually created by your backend API
      audience: "lawdesk-frontend", // Ensures the token was intended specifically for your frontend client 
    });
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      return null;
    }

    throw error;
  }
}


// session name , token , options it take this argument 
export function setSessionCookie(response, token) {
  response.cookie(SESSION_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: SESSION_DURATION_SECONDS * 1000,
  });
}

export function clearSessionCookie(response) {
  response.clearCookie(SESSION_COOKIE_NAME, cookieOptions);
}
