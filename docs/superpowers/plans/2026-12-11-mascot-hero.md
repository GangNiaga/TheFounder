# Mascot Hero Replacement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the original hero video mascot with the supplied FNDR mascot image, sized to the same hero composition and given subtle CSS motion.

**Architecture:** Create a transparent PNG derivative of the supplied white-background JPEG. Replace the canvas/video media in all three existing responsive hero variants with the same image and a small shared motion class; preserve the red hero container and tune the image fit to the existing visible footprint.

**Tech Stack:** Static HTML/CSS, Python Pillow for image processing, browser viewport checks.

**Spec:** `docs/superpowers/specs/2026-12-11-mascot-hero-design.md`

## Global Constraints

- Keep the existing red hero frame and responsive container geometry.
- CSS motion is gentle bobbing and side-to-side leaning, not genuine head turning or generated video.
- Keep the supplied JPEG unchanged; save a derived transparent asset in `landingPAGE/`.
- Do not add a runtime dependency.
- Honor `prefers-reduced-motion` by disabling the mascot animation.
- Describe the new mascot accurately in accessible markup.

## Review Focus

- White background remnants or halos: inspect the transparent PNG on the red hero.
- Transparent areas accidentally cut from the mascot: inspect hair, glasses, skin, and hoodie edges.
- Incorrect scale/crop on desktop: compare the visible figure footprint and bottom anchor with the original hero.
- Tablet/mobile variants missing the image or clipping it: check both responsive breakpoints in the browser.
- Motion contradicting reduced-motion preference or implying a real head turn: verify the media query and accessible label.

---

### Task 1: Replace the mascot media across responsive variants

**Files:**
- Create: `landingPAGE/fndr-mascot.png`
- Modify: `landingPAGE/bo.html`
- Reference: `landingPAGE/image_20261211043929.jpg`
- Reference: `docs/superpowers/specs/2026-12-11-mascot-hero-design.md`

**Interfaces:**
- Consumes: The supplied 2048 × 2048 JPEG and the existing three responsive hero variants in `bo.html`.
- Produces: One transparent PNG used by every hero variant; a shared motion style applied only to the mascot.

- [ ] **Step 1: Create the transparent mascot derivative**

Use Pillow to remove the near-white background connected to the image edges, retaining isolated white details such as the shirt. Save as `landingPAGE/fndr-mascot.png`; leave the source JPEG unchanged.

- [ ] **Step 2: Replace the video-backed media in all three hero variants**

In `landingPAGE/bo.html`, replace each hero variant's existing canvas/image/video media stack with the new PNG. Keep each variant's existing outer hero frame and responsive visibility. Set the image fit and placement so the mascot remains centered, bottom-anchored, and visually comparable in size to the original.

- [ ] **Step 3: Add scoped CSS motion and truthful accessibility**

Add a unique class for the mascot animation with subtle looping vertical bob and small side-to-side lean. Disable animation under `prefers-reduced-motion: reduce`. Change the role image's accessible label to identify the FNDR mascot without claiming a true head turn.

- [ ] **Step 4: Verify markup, image edges, and responsive rendering**

Run: inspect that `bo.html` has three references to `fndr-mascot.png`, no remaining hero `<video>` or canvas, and the original source JPEG is unchanged.

Then view the page in the browser at desktop, tablet, and mobile widths. Confirm the red frame is unchanged, the figure has no white halo or unwanted crop, and its visible footprint matches the original hero. Emulate reduced motion and confirm the mascot stays still.

- [ ] **Step 5: Run repository checks**

Run: `npm test`
Expected: all tests pass.

Run: `npm run typecheck`
Expected: typecheck passes.
