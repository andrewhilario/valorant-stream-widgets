// The scenes, in the order they play. Each is rendered to its own clip, then assemble.mjs joins them.

import { end } from "./end.mjs";
import { hook } from "./hook.mjs";
import { react } from "./react.mjs";
import { reveal } from "./reveal.mjs";
import { steps } from "./steps.mjs";
import { themes } from "./themes.mjs";

export const scenes = [hook, reveal, themes, react, steps, end];
