import { toPublicUser } from "../auth/user-response.js";
import { User } from "../models/index.js";
import { verifyPassword } from "../auth/password.js";
import {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
} from "../auth/session.js";




const emailPattern = new RegExp(process.env.EMAIL_PATTERN);
const unauthorizedMessage = "Email or password is incorrect.";
const inactiveAccountMessage ="Your account is inactive. Please contact your administrator to restore access.";




export async function getLoginFailure(user, password) {
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { status: 401, message: unauthorizedMessage };
  }

  if (!user.isActive) {
    return { status: 403, message: inactiveAccountMessage };
  }

  return null;
}

export async function login(request, response) {
  const email =
    typeof request.body?.email === "string"
      ? request.body.email.trim().toLowerCase()
      : "";
  const password = request.body?.password;

  if (
    !emailPattern.test(email) ||
    email.length > 254 ||
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response
      .status(400)
      .json({ message: "Enter a valid email and password." });
  }

  const user = await User.unscoped().findOne({
    where: { email },
    attributes: [
      "id",
      "name",
      "email",
      "passwordHash",
      "role",
      "isActive",
      "phone",
      "practiceArea",
      "company",
    ],
  });

  const loginFailure = await getLoginFailure(user, password);
  if (loginFailure) {
    return response
      .status(loginFailure.status)
      .json({ message: loginFailure.message });
  }

  setSessionCookie(response, createSessionToken(user.id));
  return response.status(200).json({ user: toPublicUser(user) });
}


//  parameter is intentionally unused request parameter that is why developer define request parameter like this _request.
export function logout(_request, response) {
  clearSessionCookie(response);
  return response.status(204).end();
}

export function currentUser(request, response) {
  return response.status(200).json({ user: toPublicUser(request.user) });
}
