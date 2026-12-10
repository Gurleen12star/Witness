import type { TaskPrivate } from "@witness/shared";
import { practiceId } from "./build.js";
import { mongoSecret } from "./mongo-build.js";
import { MONGO_SPECS } from "./mongo.data.js";
import { MONGO_SECRETS } from "./mongo.data.private.js";

/** Server only: the MongoDB bank's hidden tests and reference answers. */
export const mongoPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  MONGO_SPECS.map((spec) => {
    const secret = MONGO_SECRETS[spec.slug];
    if (!secret) throw new Error(`No hidden side for ${spec.slug}`);
    return [practiceId("mongodb", spec.slug), mongoSecret(spec, secret)];
  }),
);
