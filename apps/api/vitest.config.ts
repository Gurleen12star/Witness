import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Creates a migrated template database once; each test file then gets its own copy.
    globalSetup: ["./src/test/global-setup.ts"],
    // Password hashing is deliberately slow; give integration tests room.
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
