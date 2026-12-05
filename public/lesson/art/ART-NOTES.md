# Storybook art notes

## Dot-free creature revision

The four active `public/creatures/<color>-<ears>.webp` assets preserve the approved 320px sheet art. `design-spec/remove-dots.py` selects warm-pointy-1, warm-round-4, cool-pointy-2 and cool-round-0, masks only dark belly circles, expands the masks four pixels, and fills them with scikit-image biharmonic interpolation. RGBA pixels outside the masks and the entire alpha channel are preserved; output is lossless WebP. The already plain blue round-eared source is unchanged. Original numbered assets and `creature-generation.py` remain historical source/provenance only, not runtime assets. Run the removal script after recreating historical sources, not the historical generator alone.

Original/edited pairs and enlarged bellies were vision-reviewed: no visible circles, rings or contrasting patches; faces, ears, poses, palette and framing retained. No new AI generation was used for this revision.

## Generator and rights
Model: `cx/gpt-5.6-sol-image`, via the local 9Router image endpoint.
AI-generated via cx/gpt-5.6-sol-image for Machine Literate prototype.
This provenance note is not a guarantee of exclusive copyright or trademark clearance.

## Keeper Fern narrator additions

- `keeper-fern.webp`: 720×666 transparent waist-up painted Fern waving. Generated with `cx/gpt-5.6-sol-image` via local 9Router; exact prompt in `design-spec/fern-generation.py`, entry `fern-a`.
- `keeper-fern-face.webp`: 256×256 transparent head crop of that portrait, used decoratively inside the cream/sage narrator circle. Bubble speech supplies the accessible content; avatar has `alt=""`.
- `keeper-badge.webp` stays an insignia for Keeper’s Note and rewards, not the speaking character.
- The older no-people/no-faces QA statement below applies to the original scenery/prop batch, not these new character portraits.

## Processing
Fourteen final WebP assets, quality 82, method 6. World and desk were generated at 1536×1024 and center-cropped/resampled to 2400×1350. Props used real generated alpha, were cropped to alpha bounds and padded to the contract dimensions; home and sorter bases align near y=.95. Corner foliage was split into separate transparent layers. All work used /usr/bin/python3 with Pillow and numpy; no dependencies were installed.

The world uses one continuous painting to preserve light and geometry. world-sky is an opaque complete scene, not a sky-only painting. Far/mid/ground repeat that painting with smoothstep horizontal alpha ramps at y=.28–.36, .43–.51, and .57–.66 respectively. These overlapping layers are visually continuous at rest, but strong independent parallax could reveal duplicated terrain. Use modest offsets; runtime motion QA remains necessary.

## Anchors
Coordinates in manifest.json are normalized to final image dimensions. Door/window, lens, hopper, chute and desk tray measurements were inspected against decoded final assets. World door targets were moved to x=.36/.64 for a phone-safe central cluster. Lens radius .172 describes the usable central glass region. Measurements are approximate visual anchors, not segmentation-derived masks. Runtime hit-target alignment should still be checked in the app.

## QA and limitations
Every final asset was reviewed through vision_analyze, including transparent props composited against #1f2740. No visible text, watermarks, people or faces were found in the generated art. The source creature stickers intentionally have faces and were not regenerated. Homes have distinctly pointed amber/coral and rounded sage/teal silhouettes; home color is decorative and must never replace the ear-shape lesson cue. Sorter has a blank central lens and two distinct chutes. Both mail trays are unlabelled; the right tray has a flag.

The contact sheet shows a 16:9 assembled scene, a central 9:10 crop and prop thumbnails, using the actual manifest door/base anchors and two existing creature stickers. These flat outlined stickers remain visibly different from the painted environment (intentional source-art constraint). An automated critique flagged that mismatch and weak grounding. The contact-sheet compositor crops sticker alpha padding before drawing contact shadows; this improves grounding without altering owned-outside-scope creature art. This is a preview treatment, not a source-code change. Phone crop retains both homes and the sorter; the mail scene is wider and needs responsive UI layout consideration. No runtime scene interaction or parallax testing was performed by this art worker.

Contact sheet: /Users/openclaw/.hermes/cache/scratch/ml25d/contact-sheet.png
Raw PNGs, reproducible processing and QA previews: /Users/openclaw/.hermes/cache/scratch/ml25d/
Self-rating: 8/10 for prototype art; remaining risks are sticker/paint integration and parallax motion seams.

## Exact generation prompts
World prompt produces world-sky.webp, world-far.webp, world-mid.webp and world-ground.webp. Foliage prompt produces world-fg-left.webp and world-fg-right.webp. Other entries map directly to matching WebP filenames. Transparent entries requested background=transparent and output_format=png.

### world
Generation size: 1536x1024; transparent: false.

Wide landscape for a polished 2.5D educational sanctuary game. One continuous beautiful meadow landscape, gently elevated view looking across a broad empty oval sunlit clearing in center lower half. A soft sandy path enters from bottom center, then forks toward left and right at mid-height. Open grassy landing spots near x=35% and 65%, y=62%; all important content in middle 45% width. Horizon at 40% height. Distant layered sage and lavender hills and tiny floating grassy islets, softly glowing dusky golden sky with peach clouds. A few tall rounded trees ONLY at far left and far right edge, wildflowers tiny and sparse. Large uncluttered central clearing for later placement of machine and homes. NO buildings, NO houses, NO machine. Background lower saturation and contrast than sticker foreground. Compose for later crop from 3:2 to 16:9 removing some top and bottom. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### foliage
Generation size: 1536x1024; transparent: true.

Transparent PNG cutout of TWO SEPARATE small meadow foliage clusters, one at far bottom left and one at far bottom right, with a vast fully transparent empty gap between. Each cluster contains broad sage and teal leaves, tiny peach and cream flowers, a few delicate grass stems. Framing elements for game landscape corners; growth rises inward a little, no floating bits. Foliage only, no ground slab, no background. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### home-glimmer
Generation size: 1024x1024; transparent: true.

Single game prop, transparent background: a tall narrow pointed crystal-shard cottage, strong triangular asymmetrical silhouette, glowing warm amber and coral peach facets, steep pointed roof made of large crystal shards, a SINGLE visible arched wooden door at lower center, little round amber window high on the facade, a small earthy foundation. Cozy handcrafted building, not photorealistic. Front three-quarter view, completely visible isolated object with generous padding, centered, base near 95% height. No signs or runes, no second door, no face. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### home-mossback
Generation size: 1024x1024; transparent: true.

Single game prop, transparent background: a LOW WIDE ROUNDED mossy stone burrow cottage, sage and teal green domed turf roof, rounded pale stone boulders, a SINGLE large round wooden teal door at front center, one tiny round window off to side, a few tiny pale flowers. Strong squat oval silhouette, distinctly round rather than pointed. Cozy handcrafted building, not photorealistic. Front three-quarter view, completely visible isolated object with generous padding, centered, base near 95% height. No signs, no runes, no second door, no face. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### sorter
Generation size: 1024x1024; transparent: true.

Single isolated game prop, transparent PNG: a whimsical friendly wood-and-brass creature sorting MACHINE, front view almost symmetrical. Large broad funnel hopper opening at top. One BIG circular clear glass lens in the center of the wooden body, perfectly BLANK pale cream/blue lightly translucent interior, no marks and no object inside; lens is the main focal point. Brass ring around lens. TWO broad curved smooth brass exit chutes slope outward to lower left and lower right, each with a clearly visible open exit. Short solid wooden feet. Chunky simple clean geometry, minimal knobs, no face, no eyes, no mouth, not a robot. Keep full prop inside image with generous padding, centered base at 95% height. A touch of muted teal painted trim and warm coral detail. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### mail-desk
Generation size: 1536x1024; transparent: false.

Wide game background: cozy old wooden desk in a softly lit sanctuary office, viewed from slightly above, simple friendly old cream and muted teal computer monitor centered, BLANK gently glowing pale screen with absolutely no icons or text. Two large clearly separate wooden sorting trays on desk in the lower half: LEFT tray dull rusty weathered wood with a few untidy blank paper scraps, RIGHT tray warm clean tidy wood with a tiny coral triangular flag. Plenty of empty space inside both trays for game envelopes. Monitor center at 50% x 37% y, trays centers at 33% and 67% x 68% y. All important content fits central 60% width. A low-clutter lavender wall with one small leaf plant far at edge, warm sunlight. No keyboard letters, avoid visible keyboard entirely. Compose for 16:9 crop of top and bottom. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### envelope-grandma
Generation size: 1024x1024; transparent: true.

Single isolated lovely special envelope on fully transparent background. Warm cream paper with blush pink edges, back flap facing viewer, a RED HEART-shaped wax seal at flap tip and one tiny peach flower tucked beside seal. Clearly an envelope, smooth simple shape, slight three-quarter angle, centered fully visible. No writing, no stamps with characters. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### envelope-plain
Generation size: 1024x1024; transparent: true.

Single isolated plain pale cream paper envelope on fully transparent background. Back flap facing viewer, simple folded triangular flap, no seal, no decoration, slight three-quarter angle, centered fully visible. No writing, no stamp, no characters. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

### sparkle
Generation size: 1024x1024; transparent: true.

Exactly ONE soft four-point golden star sparkle on fully transparent background, long tapered vertical points and shorter tapered horizontal points, warm cream center and pale golden edges, delicate subtle luminous halo, perfectly clean simple silhouette, centered. No additional stars, no other objects. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters

## Lesson extras — Grandma, everyday apps, and dogs

Generated with `cx/gpt-5.6-sol-image` through the existing local 9Router image endpoint. Exact prompt IDs below refer to the `JOBS` entries in `design-spec/lesson-extras-generation.py`; its shared `STYLE` and `DOG` strings are part of those prompts. Raw PNG intermediates are scratch-only at `/Users/openclaw/.hermes/cache/scratch/lesson-extras/`. All delivered files use WebP quality 82, method 6.

The paintings follow the existing warm cream/peach/coral/sage/teal palette, upper-left golden light, lavender shadows, rounded readable shapes and soft matte gouache finish. Grandma was referenced to Keeper Fern; app scenes to the existing mail desk; Photos additionally to the existing warm-pointy and cool-round creatures. Dog variants use the first brown dog as an identity reference. These are painted illustrations, not real photographs.

| File (relative to public/art/) | Dimensions | Bytes | Prompt ID / derivation | Final visual QA |
| --- | --- | ---: | --- | --- |
| `grandma.webp` | 720×666 | 61794 | `grandma` | Pass: kind older woman, glasses, cardigan, heart card; coherent face/hands; transparent background; no lettering. |
| `grandma-face.webp` | 256×256 | 18246 | `grandma`; crop `(200, 0, 520, 320)` from final portrait, LANCZOS resize | Pass: same character, complete centered head and glasses, transparent background; checked at 48px. |
| `app-photos.webp` | 1200×800 | 101618 | `app-photos` | Pass: album and grouped creature photographs, coherent faces, no captions or lettering. |
| `app-email.webp` | 1200×800 | 59572 | `app-email` | Pass: distinct tidy and junk trays with envelopes, warm painted desk, no labels or lettering. |
| `app-music.webp` | 1200×800 | 67656 | `app-music` | Pass: record player, headphones, song cards and pictorial music notes; no lettering. |
| `app-voice.webp` | 1200×800 | 46958 | `app-voice` | Pass: rounded speaker, sound waves and blank speech bubble; no lettering. |
| `dog-grass-1.webp` | 600×440 | 32518 | `dog-grass-1` | Pass: brown left-facing dog on grass, four visible legs/paws, coherent anatomy, no lettering. |
| `dog-grass-2.webp` | 600×440 | 27840 | `dog-grass-2` | Pass: tan left-facing dog on grass, four visible legs/paws, consistent breed shape, no lettering. |
| `dog-grass-3.webp` | 600×440 | 30004 | `dog-grass-3` | Pass: gray-brown left-facing dog on grass, four visible legs/paws, consistent breed shape, no lettering. |
| `dog-beach.webp` | 600×440 | 18776 | `dog-beach` | Pass: brown left-facing dog on sand, four visible legs/paws, matching breed/framing, no lettering. |

All ten final WebPs were individually inspected with `vision_analyze` for style, unwanted text, malformed faces and anatomy. File dimensions, byte counts and color modes were independently read with Pillow. Grandma and her face crop are RGBA; the eight scene/dog images are opaque RGB. No requested asset is missing.

Usage: retain Grandma's transparent silhouette and use `grandma-face.webp` for the round avatar. App scenes are 3:2; dog illustrations are 600:440 and should not be tightly cropped, so every paw stays visible. Add accessible labels and any Inbox/Spam/song names in the interface, not inside the paintings. Preserve the dog set's common framing when comparing grass training examples with the beach example. The face crop is a documented manual postprocessing step rather than a separate generation; the generation script does not automatically recreate it.

### keeper-badge
Generation size: 1024x1024; transparent: true.

Single isolated painted wooden and brass achievement medal badge on transparent background. Beautiful rounded wooden medallion with warm brass border and ONE raised golden five-point star in center; two short muted teal ribbon tails below. Designed for a sanctuary sorting keeper. No text, no words, no lettering, no writing, no symbols other than the central star. Centered, complete object with generous padding. soft gouache storybook painting, modern indie animated film background (Ghibli-meets-Cartoon-Saloon), clean readable shapes, gentle painterly texture, warm golden-hour light from upper left, soft lavender shadows, palette of peach, warm gold, sage and teal greens, dusky lavender sky accents, low clutter, no text, no letters, no watermark, no people, no characters
