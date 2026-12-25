# ADR 0003: Coding problems are made from families

- Status: Accepted
- Date: 2026-12-25

## Context

DSA alone needs more than 5,500 problems, all our own, solvable in four languages, each with visible
and hidden tests that are certainly right. Written one by one, answers get typed wrongly and nobody
can check them.

## Decision

`packages/content/src/foundry` holds families: one idea with its parameters, a reference solution in
TypeScript, and the ways it is asked. The build runs the reference on seeded inputs (small, large and
corner cases) and writes statements and tests. Unit tests compare the references with slow solutions.
The browser gets statements and visible tests; hidden ones stay on the server.

## Consequences

- An answer can't be wrong unless the reference is, and then one fix repairs every problem of the family.
- Problems within a family resemble each other. Sheets therefore take each idea once before any twice.
- Statements are only as varied as the family's wording: new families are worth more than more variants.
