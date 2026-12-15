# Pass 04 — HUD
Build from the previous standalone HTML with `node build.mjs Pass03.html Pass04.html`. The existing dock function applies the scoped HUD class only in capital, exploration and map views, excluding active battles and vehicles. A ResizeObserver calculates the available tools area between navigation and minimap. CSS grid arranges existing buttons; no new game concepts or dependencies.

Browser tests: 1280×800 and 960×600; capital and map load; click Earth map and Capital; Academy modal and Teacher Studio open; six stations and nine streamed chunks preserved. Initial software renderer. No page errors observed. Original capital tools/minimap overlap reproduced; final three pairwise overlap checks passed in tested viewports. Phone, flight and battle transitions not fully tested. Full playable HTML and screenshots supplied separately.

Reference: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Basic_concepts (layout technique, no copied assets).

Next: review game context, existing controls and screenshots, then improve current movement and animation or existing environment rendering; test, capture before/after and commit.
