import { isDeskTrack } from "@witness/shared";
import { boot } from "./boot";
import { Desks } from "./features/desk/Desks";

// Every desk is this one program; the page's HTML says which track it's for.
const track = document.body.dataset["track"];
boot(<Desks first={isDeskTrack(track) ? track : "ai_ml"} />);
