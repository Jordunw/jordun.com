import type { Content } from "@/content";
import type { Target } from "../ui";

// The places on the island map (assets/swf/map/Map2011.swf). Each is a clip in the map's `id_0` layer, with a
// second frame that pops it out a little. A place is active (hoverable, with a tooltip, and a link) when it has
// a destination: to open a new page from the map, add `to` and `label` to its entry.

export interface Place {
  /** The clip's instance name in the movie. */
  clip: string;
  /** What the place is in the game. */
  name: string;
  /** Where it takes you, and what the tooltip says. */
  to?: Target;
  label?: string;
}

export function places(content: Content): Place[] {
  return [
    { clip: "id_14", name: "Igloos", to: { page: "igloo" }, label: "My Igloo" },
    { clip: "id_3", name: "Dock", to: { page: "contact" }, label: "Contact" },
    { clip: "id_9", name: "Dojo", to: { page: "projects" }, label: "Projects" },
    { clip: "id_6", name: "Ski Village", to: { href: content.links.resume, external: true }, label: "Resumé" },
    { clip: "id_10", name: "Mine", to: { page: "experience" }, label: "Experience" },
    { clip: "id_1", name: "Town", to: { page: "stage" }, label: "The Stage" },
    { clip: "id_2", name: "Plaza" },
    { clip: "id_4", name: "Snow Forts" },
    { clip: "id_5", name: "Beach" },
    { clip: "id_7", name: "Ski Hill" },
    { clip: "id_8", name: "Stadium" },
    { clip: "id_11", name: "Forest" },
    { clip: "id_12", name: "Cove" },
    // id_13, the Iceberg, has no pop-out frame
  ];
}

export const activePlaces = (content: Content) => places(content).filter((p): p is Place & Required<Pick<Place, "to" | "label">> => !!(p.to && p.label));
