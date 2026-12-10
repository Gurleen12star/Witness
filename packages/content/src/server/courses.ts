import { aspnetKit } from "./aspnet.js";
import { buildServerCourse } from "./build.js";
import { djangoKit } from "./django.js";
import { fastapiKit } from "./fastapi.js";
import { goKit } from "./go.js";
import type { Built } from "./kit.js";
import { springKit } from "./spring.js";

/** The server courses whose tasks are written, built from the shared specs. */
export const SERVER_COURSES: Built[] = [
  buildServerCourse("go", goKit),
  buildServerCourse("fastapi", fastapiKit),
  buildServerCourse("django", djangoKit),
  buildServerCourse("spring", springKit),
  buildServerCourse("aspnet", aspnetKit),
];
