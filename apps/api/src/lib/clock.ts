/** The current time. Injected so tests can move time forward without waiting. */
export type Clock = { now: () => Date };

export const systemClock: Clock = { now: () => new Date() };

export const addSeconds = (date: Date, seconds: number) =>
  new Date(date.getTime() + seconds * 1000);

// One definition of age for the website and the API.
export { ageOn, todayInIndia } from "@witness/shared";
