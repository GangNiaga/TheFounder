# Mascot hero replacement

## Intent
Replace the existing Fuzz video mascot in `landingPAGE/bo.html` with the user's
uploaded FNDR mascot image, retaining the existing red hero composition and
approximately the same on-screen size.

## Goals and constraints
- Use `landingPAGE/image_20261211043929.jpg` as the mascot source.
- Remove the white image background so the mascot sits naturally on the red
  hero.
- Apply subtle CSS bobbing and side-to-side leaning. This is a lightweight
  motion effect, not a generated video or a true head-turn animation.
- Update all responsive hero variants and preserve their existing container
  dimensions and positioning. Use an accurate accessible label for the new
  mascot without claiming it turns its head.
- Keep the mascot's visible scale and bottom anchoring visually consistent
  with the current hero; adapt the square source image's fit rather than
  changing the hero frame.

## Approaches considered
- Use the supplied still image with gentle CSS motion (chosen): fits the
  available tools and keeps the existing page self-contained.
- Replace it with a real head-turn video: closest to the source concept, but
  no video-generation tool is available here; the user can provide a clip
  later.
- Use a static image: simplest, but loses the movement the user asked to keep.

## Scope and non-goals
Only replace the hero mascot and add its motion styling. Do not redesign the
hero, alter the page copy, or claim that the CSS effect is a generated video.
