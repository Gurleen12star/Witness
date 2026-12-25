import { isDeskTrack } from "@witness/shared";
import { boot } from "./boot";
import { DeskPage } from "./features/desk/DeskPage";

// Every desk is this one program; the page's HTML says which track it's for.
const track = document.body.dataset["track"];
boot(<DeskPage track={isDeskTrack(track) ? track : "ai_ml"} />);
