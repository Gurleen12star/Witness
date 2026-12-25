# ADR 0002: One desk for every track but full stack

- Status: Accepted
- Date: 2026-12-25

## Context

The AI track had a dashboard, Learn, Practice, Hiring, Progress and Profile of its own. Data,
fundamentals, DSA and HFT need the same views with other content. Five copies would drift apart
within weeks.

## Decision

One set of components, `features/desk`, takes a track as a parameter. Each track has a page of its own
(`/ai/`, `/data/`, `/fundamentals/`, `/dsa/`, `/hft/`) with the same entry chunk. What differs is data:
courses, words, tabs that are left out, hiring rounds. A student's plan and progress are kept per track.

## Consequences

- A fix or a new view reaches all tracks at once.
- The desk downloads the list of every track's courses and problems, about 100 KB gzipped. If it grows
  much further, split the list by track.
- Full stack keeps its own dashboard, because a student there chooses a stack instead of courses.
