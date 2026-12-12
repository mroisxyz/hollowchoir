// Hollow Choir boots here: one app object, the input bindings, and optionally a
// deterministic screenshot scene from the query string.

import { makeApp } from './flow.js';
import { bindInput } from './ui/input.js';
import { renderApp } from './ui/render.js';
import { applyShot } from './ui/shots.js';

const app = makeApp();
bindInput(app);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') ?? undefined;

if (shot) {
  const handled = applyShot(app, shot, seed);
  if (!handled) renderApp(app);
} else {
  renderApp(app);
}

// A small handle for the browser QA pass and for curious players in the console.
window.hollow = app;
