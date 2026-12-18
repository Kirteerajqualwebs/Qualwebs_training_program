import { User } from "../models/index.js";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "../auth/session.js";

function unauthorized(response) {
  clearSessionCookie(response);
  return response.status(401).json({ message: "Authentication required." });
}

export async function requireAuth(request, response, next) {
  const token = request.cookies?.[SESSION_COOKIE_NAME];

  if (!token) {
    return unauthorized(response);
  }

  const session = verifySessionToken(token);

  // console.log("session data : " ,session)

  if (!session || typeof session.sub !== "string") {
    return unauthorized(response);
  }

  const user = await User.findByPk(session.sub);

  if (!user || !user.isActive) {
    return unauthorized(response);
  }

  request.user = user;
  return next();
}

// - Outer function executes when you register the route.
// - Inner function executes when a matching HTTP request reaches that middleware.

// like this const middleware = requireRole("ADMIN");

// we can also have the other way to handle this but for other way we need to define static role and for all the roles we need to define the  separate middleware this middleware handle dynamic for all the roles
export function requireRole(role) {
  return (request, response, next) => {
    if (request.user?.role !== role) {
      return response
        .status(403)
        .json({ message: "You do not have permission." });
    }

    return next();
  };
}
