# Simulation console layout

The scene is the product. The interface is a console around it: quick to read, quiet at rest, easy to fold away, and shaped by the experiment rather than a shared template. These rules apply to the generated dock and to every bespoke `ui.tsx`.

They come from established UI practice rather than taste:

- [Progressive disclosure (Nielsen Norman Group)](https://www.nngroup.com/articles/progressive-disclosure/) and [design guidelines for complex applications](https://www.nngroup.com/articles/complex-application-design): show the few things needed most of the time, make the way to secondary detail obvious, and keep the transition in place.
- [High Performance HMI and ISA-101 display hierarchy](https://www.isa.org/getmedia/06130a38-f7af-4b35-8c9c-2c34f25c1977/The-High-Performance-HMI-Overview-v2-01.pdf): overview and control displays stay calm, a neutral palette makes exceptions stand out, important values have context and units, and detail is exposed in levels instead of all at once.
- [Game HUD design principles](https://gamedesign.gg/articles/hud-design-principles): group related information into a small number of clusters at the edges, keep the play area clear, do not balance panels across corners, and judge every persistent element by what it costs the scene.
- [Material Design layout](https://m3.material.io/foundations/layout/understanding-layout/parts-of-layout), [spacing](https://m3.material.io/foundations/layout/understanding-layout/spacing) and [side sheets](https://m3.material.io/components/side-sheets/guidelines): group related controls through proximity and containment, use panes or temporary sheets for secondary content, and let larger screens show more canvas rather than more chrome.

## Rules

1. **Keep the action area clear.** The canvas centre and lower middle belong to the simulation. Keep HUD clusters at the edges, and make every fixed panel report its real size so the camera reframes around it. Folding or expanding a panel must reclaim or return canvas space.
2. **Rank information by frequency and urgency.** Persistent chrome is transport (play, reset) and the one primary direct action. Live status is compact and glanceable. Controls, scenarios and presets are occasional: group them in one collapsible panel. Help, assumptions and long hints stay in the info sheet.
3. **One primary cluster, at most one secondary cluster.** Put related controls together and keep live status visibly separate from controls and transport. Do not scatter related values across opposite corners to look balanced. A scene can still have its own identity through placement, direct manipulation, copy and visual treatment.
4. **Progressive disclosure with an obvious handle.** Start with the compact view. Label the expand/collapse control, use `aria-expanded` and `aria-controls`, keep it in the same place in both states, and label what is inside (`Road report`, `Road controls`, `Show data`). Folded panels still show the essential status they replace.
5. **Data earns its place.** Do not add a history chart or sparkline by habit. Show the live value with its unit, and use an analog indicator such as a bar, gauge or dial when relative position is the decision. Add a trend only when it answers a question the live value cannot, and keep it out of the default view. Colour highlights exceptions or alerts; never colour alone.
6. **Big screens get more canvas, not more HUD.** Keep panels fixed and narrow (about 300 to 360 px), anchor them below the stage bar and edge keys, and keep occasional panels folded until asked for. On phones the persistent strip stays compact and secondary content opens in a bottom sheet. The same collapsible panel must work at both sizes.
7. **Legible in every state.** Use glass surfaces and theme tokens, tabular numerals for live values, 44 px targets, visible focus and reduced motion. Text and controls must never share a region with a chart or another panel. Re-check light and dark, 320 px phones, landscape phones, 1280x720 laptops and wide screens after any layout change.
8. **Stable anchors.** Panels keep their corner or edge position as content changes. Measure the panels after every fold, expand, preset or resize and report insets again so the subject stays clear.

## Checklist for a new simulation interface

- Can the scene be understood with only the stage bar, edge keys, a compact status readout and a small transport strip?
- Is every secondary control group in one clearly labelled collapsible panel, closed by default when it is occasional?
- Does collapsing it visibly increase free canvas space and reframe the subject?
- Is there a chart, and if so what decision does it answer that the live number or analog gauge does not?
- On a phone, is the bottom strip compact with settings in a sheet, and does it fit at 320 px and in landscape?
- Does anything overlap at 1280x720, 390x844, 320x640 or with the longest live text (two-digit counts, long labels)?
- Do light, dark, reduced motion, keyboard and screen-reader paths still work?
