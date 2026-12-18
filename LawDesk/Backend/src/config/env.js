import "dotenv/config";

function requiredValue(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function positiveInteger(name, value) {
  const parsedValue = Number(value);

  if (
    !Number.isInteger(parsedValue) ||
    parsedValue < 1 ||
    parsedValue > 65535
  ) {
    throw new Error(`${name} must be an integer between 1 and 65535.`);
  }

  return parsedValue;
}


// Object.freeze() prevents properties of an object from being added, removed, or changed.
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: positiveInteger("PORT", process.env.PORT || "5000"),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
  database: Object.freeze({
    host: requiredValue("DB_HOST"),
    port: positiveInteger("DB_PORT", process.env.DB_PORT || "5432"),
    name: requiredValue("DB_NAME"),
    user: requiredValue("DB_USER"),
    password: requiredValue("DB_PASSWORD"),
  }),
});
