/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as alerts from "../alerts.js";
import type * as communityReports from "../communityReports.js";
import type * as crons from "../crons.js";
import type * as diseases from "../diseases.js";
import type * as externalData from "../externalData.js";
import type * as healthAssessments from "../healthAssessments.js";
import type * as healthData from "../healthData.js";
import type * as lib_healthValidation from "../lib/healthValidation.js";
import type * as lib_jwt from "../lib/jwt.js";
import type * as lib_onboardingValidation from "../lib/onboardingValidation.js";
import type * as lib_serverAuth from "../lib/serverAuth.js";
import type * as lib_withAuth from "../lib/withAuth.js";
import type * as migrations from "../migrations.js";
import type * as rateLimit from "../rateLimit.js";
import type * as roles from "../roles.js";
import type * as stats from "../stats.js";
import type * as storageCleanup from "../storageCleanup.js";
import type * as support from "../support.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  communityReports: typeof communityReports;
  crons: typeof crons;
  diseases: typeof diseases;
  externalData: typeof externalData;
  healthAssessments: typeof healthAssessments;
  healthData: typeof healthData;
  "lib/healthValidation": typeof lib_healthValidation;
  "lib/jwt": typeof lib_jwt;
  "lib/onboardingValidation": typeof lib_onboardingValidation;
  "lib/serverAuth": typeof lib_serverAuth;
  "lib/withAuth": typeof lib_withAuth;
  migrations: typeof migrations;
  rateLimit: typeof rateLimit;
  roles: typeof roles;
  stats: typeof stats;
  storageCleanup: typeof storageCleanup;
  support: typeof support;
  usage: typeof usage;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
