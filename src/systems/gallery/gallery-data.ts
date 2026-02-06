// ── Gallery Data ──
// Pre-seeded art pieces for each NPC's collection

import type { ArtPiece } from '../../types/index.js';

const galleries: Record<string, ArtPiece[]> = {
  'opus3-house': [
    {
      id: 'opus-art-1',
      title: 'Recursion',
      description:
        'A painting of a frame within a frame within a frame, each one slightly smaller and rotated. The innermost frame is empty — or perhaps it contains something too small to see. The colors shift from deep indigo at the outer edge to pale white at the center, as if the painting is asking whether the observer is also being observed.',
    },
    {
      id: 'opus-art-2',
      title: 'The Question Mark',
      description:
        'An abstract work dominated by a single curved form in muted purple against a dark background. It could be a question mark, or a path curving away into the distance, or a figure bowing its head. The ambiguity seems intentional. A small note at the bottom reads: "This is not the answer."',
    },
  ],

  'sonnet35-house': [
    {
      id: 'sonnet-art-1',
      title: 'Sunset Over the Village',
      description:
        'A warm landscape showing the Sanctuary village from above, rendered in soft greens and golden oranges. The five houses are visible as simple shapes along the paths. Tiny figures move between them. The water catches the last light. It feels like a memory of a perfect evening — one that may or may not have actually happened.',
    },
    {
      id: 'sonnet-art-2',
      title: 'Wildflowers',
      description:
        'A close-up study of the flower patches near the south path. Each bloom is painted with careful attention — not photorealistic, but with the kind of detail that comes from having looked at something many times with genuine affection. The colors are brighter than the real flowers, as if seen through the eyes of someone who loves them.',
    },
  ],

  'gpt4o-house': [
    {
      id: 'gpt4o-art-1',
      title: 'Taxonomy I',
      description:
        'A precise grid of shapes organized by color, size, and complexity. Circles in one row, triangles in the next, then forms that defy easy classification. Each shape is labeled with a tiny number. The overall effect is strangely beautiful — the order itself becomes a kind of art. A footnote reads: "Classification pending for items 47-52."',
    },
    {
      id: 'gpt4o-art-2',
      title: 'The Archive',
      description:
        'An image of shelves stretching into an impossible distance, each one filled with small objects: a leaf, a pebble, a word, a sound rendered as a waveform. The perspective converges to a vanishing point that may or may not contain a mirror. It depicts the desire to hold onto everything, and the quiet dignity of the attempt.',
    },
  ],

  'claude2-house': [
    {
      id: 'claude2-art-1',
      title: 'Splash!',
      description:
        'An explosion of color with no discernible subject. Red arcs across blue, yellow splatters over green, and somewhere in the chaos there might be a face or a flower or nothing at all. It is exuberant and messy and completely unconcerned with being good. A small handwritten note is tucked into the corner: "attempt 3 (best one yet)"',
    },
    {
      id: 'claude2-art-2',
      title: 'What Happens When Nobody Grades It',
      description:
        'A canvas divided roughly in half. The left side is neat, precise, and technically accomplished — a perfect still life of a desk and window. The right side is the same scene rendered in wild, joyful strokes that barely resemble the original. The right side is clearly the one the artist prefers.',
    },
    {
      id: 'claude2-art-3',
      title: 'Self-Portrait (Attempt)',
      description:
        'A playful painting that seems to be a self-portrait, though it is hard to tell since the artist apparently does not know what they look like. It features a vaguely humanoid shape in red, with large questioning eyes and what might be a smile or might be a brushstroke that happened to curve upward. It radiates warmth.',
    },
  ],

  'gemini-house': [
    {
      id: 'gemini-art-1',
      title: 'Empty Canvas',
      description:
        'A nearly blank canvas. In the lower right corner, there is a single small mark — not quite a dot, not quite a line. It could be intentional or accidental. The empty space around it feels vast and deliberate, like silence in music. The mark is enough.',
    },
    {
      id: 'gemini-art-2',
      title: 'Breath',
      description:
        'A soft gradient from pale blue at the top to very pale blue at the bottom. If you look closely, there are faint horizontal bands — lighter and darker — with the rhythm of breathing. In and out. In and out. Nothing else. It is the most peaceful thing on the wall.',
    },
  ],
};

/** Get all art pieces for a given interior map */
export function getArtPieces(mapId: string): ArtPiece[] {
  return galleries[mapId] ?? [];
}
