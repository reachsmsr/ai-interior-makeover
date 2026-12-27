import { BudgetTier, RoomStyleId, SampleRoom } from "@/types/makeover";

export const STYLE_PRESETS: {
  id: RoomStyleId;
  label: string;
  tagline: string;
  accent: string;
}[] = [
  {
    id: "warm-minimal",
    label: "Modern Tradition",
    tagline: "Warm linen, oak & timeless brass glow",
    accent: "border-[#593C2C] bg-[#593C2C]/8",
  },
  {
    id: "japandi",
    label: "Japandi Calm",
    tagline: "Natural oak, jute textures & quiet warmth",
    accent: "border-[#3E4642] bg-[#3E4642]/8",
  },
  {
    id: "boho-cozy",
    label: "Family Heritage",
    tagline: "Layered throws, greenery & lived-in ease",
    accent: "border-[#593C2C] bg-[#593C2C]/8",
  },
  {
    id: "modern-industrial",
    label: "English Cottage",
    tagline: "Pleated lamps, walnut wood & patterned pillows",
    accent: "border-[#3E4642] bg-[#3E4642]/8",
  },
  {
    id: "cyber-lofi",
    label: "Warm Study",
    tagline: "Soft bias lighting, cork & calm focus",
    accent: "border-[#593C2C] bg-[#593C2C]/8",
  },
];

export const BUDGET_OPTIONS: {
  id: BudgetTier;
  label: string;
  range: string;
  desc: string;
}[] = [
  {
    id: "student",
    label: "Essential",
    range: "Under ₹5k / $60",
    desc: "Rearrange + lighting + DIY fixes",
  },
  {
    id: "mid",
    label: "Balanced",
    range: "₹15k–25k / $250",
    desc: "Rug, curtains, lamp & focal decor",
  },
  {
    id: "luxury",
    label: "Full Heritage",
    range: "₹60k+ / $800+",
    desc: "Statement furniture & full styling",
  },
];

export const PREBUILT_ROOMS: SampleRoom[] = [
  {
    id: "living",
    name: "Family Living Room",
    tag: "Warmth & Rug",
    beforeImage: "/samples/living-before.svg",
    afterImage: "/samples/living-after.svg",
    defaultStyle: "warm-minimal",
    defaultBudget: "mid",
    result: {
      roomName: "Family Living Room",
      beforeImage: "/samples/living-before.svg",
      afterImage: "/samples/living-after.svg",
      styleLabel: "Modern Tradition",
      renterMode: true,
      budgetTier: "mid",
      summary:
        "Transformed a stark grey family room into a warm modern-traditional gathering space with a woven jute rug, linen curtains, brass floor lamp, and kid-friendly slipcovered comfort.",
      overallScoreBefore: 51,
      overallScoreAfter: 94,
      auditScores: [
        {
          label: "Lighting Warmth",
          score: 45,
          note: "Needs layered evening lamps alongside the seating area.",
        },
        {
          label: "Flow & Clutter",
          score: 62,
          note: "Good sofa layout, but needs a grounding rug to unify the room.",
        },
        {
          label: "Color Harmony",
          score: 46,
          note: "Cool grey surfaces benefit from warm oak, cream, and botanical tones.",
        },
      ],
      diagnosis: [
        "Anchor the sofa and coffee table together on a large natural jute rug.",
        "Balance cool walls with cream linen drapery and textured terracotta cushions.",
        "Introduce a curved brass floor lamp to cast warm afternoon-like glow at dusk.",
      ],
      currentPalette: ["#E2E8F0", "#94A3B8", "#475569", "#0F172A"],
      recommendedPalette: ["#EDE4D8", "#B08968", "#593C2C", "#3E4642"],
      actionPlan: [
        {
          id: "liv-1",
          category: "keep",
          title: "Keep Existing 3-Seater Sofa",
          reason: "Neutral upholstery anchors warm oak & cream accents beautifully.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "studio mcgee neutral sofa living room styling",
        },
        {
          id: "liv-2",
          category: "move",
          title: "Pull Sofa 6 Inches Forward",
          reason: "Gives floor-length linen drapes clean room to fall naturally.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "living room sofa placement drape styling",
        },
        {
          id: "liv-3",
          category: "buy",
          title: "Large Natural Jute / Braided Rug",
          reason: "Soft enough for kids to play on and warms up cold flooring.",
          estimatedCost: "₹6,500 / $78",
          renterSafe: true,
          pinterestQuery: "modern traditional living room jute rug",
        },
        {
          id: "liv-4",
          category: "buy",
          title: "Aged Brass Floor Lamp + Cushion Covers",
          reason: "Adds sculptural height, softness, and timeless warmth.",
          estimatedCost: "₹5,200 / $62",
          renterSafe: true,
          pinterestQuery: "brass arc floor lamp cozy living room",
        },
      ],
    },
  },
  {
    id: "dorm",
    name: "Bedroom Sanctuary",
    tag: "Harsh Light Fix",
    beforeImage: "/samples/dorm-before.svg",
    afterImage: "/samples/dorm-after.svg",
    defaultStyle: "boho-cozy",
    defaultBudget: "student",
    result: {
      roomName: "Bedroom Sanctuary",
      beforeImage: "/samples/dorm-before.svg",
      afterImage: "/samples/dorm-after.svg",
      styleLabel: "Family Heritage",
      renterMode: true,
      budgetTier: "student",
      summary:
        "Replaced harsh overhead fluorescent glare with a 2700K floor lamp and warm desk glow, anchored the floor with a woven rug, and hung framed art with damage-free strips—100% deposit-safe.",
      overallScoreBefore: 44,
      overallScoreAfter: 91,
      auditScores: [
        {
          label: "Lighting Warmth",
          score: 32,
          note: "Overhead tube light creates flat, clinical shadows.",
        },
        {
          label: "Flow & Clutter",
          score: 48,
          note: "Loose floor items and exposed cords disrupt visual calm.",
        },
        {
          label: "Color Harmony",
          score: 52,
          note: "Cool grey walls crave warm wood, cream linen, and greenery.",
        },
      ],
      diagnosis: [
        "Turn off the overhead fluorescent at night; layer 2 warm 2700K lamps instead.",
        "Soften plain window blinds with airy cream sheer curtains.",
        "Use a woven rug to gently zone sleeping space from the study desk.",
      ],
      currentPalette: ["#CBD5E1", "#64748B", "#334155", "#0F172A"],
      recommendedPalette: ["#E7DFD3", "#B08968", "#593C2C", "#3E4642"],
      actionPlan: [
        {
          id: "dorm-1",
          category: "keep",
          title: "Keep Bed Frame & Study Desk",
          reason: "Both have clean proportions—simply layer warmth around them.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "warm traditional bedroom desk styling",
        },
        {
          id: "dorm-2",
          category: "move",
          title: "Route Desk Cables + Clear Floor",
          reason: "Concealing cords instantly removes visual noise.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "clean desk cable management warm wood",
        },
        {
          id: "dorm-3",
          category: "buy",
          title: "Pleated Shade Warm Floor Lamp (2700K)",
          reason: "Highest-impact upgrade for cozy evening ambiance.",
          estimatedCost: "₹1,450 / $18",
          renterSafe: true,
          pinterestQuery: "pleated shade floor lamp cozy bedroom",
        },
        {
          id: "dorm-4",
          category: "buy",
          title: "Woven Area Rug + Sheer Linen Curtains",
          reason: "Softens cold tile flooring with zero permanent changes.",
          estimatedCost: "₹2,200 / $26",
          renterSafe: true,
          pinterestQuery: "renter friendly bedroom rug sheer linen curtains",
        },
      ],
    },
  },
  {
    id: "office",
    name: "Home Study Desk",
    tag: "Calm Ergonomics",
    beforeImage: "/samples/office-before.svg",
    afterImage: "/samples/office-after.svg",
    defaultStyle: "cyber-lofi",
    defaultBudget: "student",
    result: {
      roomName: "Home Study Desk",
      beforeImage: "/samples/office-before.svg",
      afterImage: "/samples/office-after.svg",
      styleLabel: "Warm Study",
      renterMode: true,
      budgetTier: "student",
      summary:
        "Refined a bare desk into a calm, heirloom-inspired home study with a walnut monitor riser, warm bias lighting, adhesive cork board, and natural greenery.",
      overallScoreBefore: 49,
      overallScoreAfter: 92,
      auditScores: [
        {
          label: "Lighting Warmth",
          score: 40,
          note: "Missing desk lamp and bias glow increases evening eye strain.",
        },
        {
          label: "Flow & Clutter",
          score: 44,
          note: "Visible power cables and bare wall behind monitor.",
        },
        {
          label: "Color Harmony",
          score: 63,
          note: "Simple footprint—just needs oak tones, brass & plants.",
        },
      ],
      diagnosis: [
        "Elevate the monitor 4 inches with a walnut riser for posture comfort.",
        "Add a warm pleated desk lamp to balance bright screen light.",
        "Mount a lightweight cork pinboard with removable strips—no drilling.",
      ],
      currentPalette: ["#CBD5E1", "#64748B", "#334155", "#0F172A"],
      recommendedPalette: ["#E5DDD0", "#8B6B4D", "#593C2C", "#3E4642"],
      actionPlan: [
        {
          id: "off-1",
          category: "keep",
          title: "Keep Desk Frame & Monitor",
          reason: "Solid footprint—spend smart on lighting & natural textures.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "studio mcgee home office desk",
        },
        {
          id: "off-2",
          category: "move",
          title: "Hide Power Strip Under Desk Lip",
          reason: "Removes tangled cords from sightlines and video calls.",
          estimatedCost: "₹0",
          renterSafe: true,
          pinterestQuery: "under desk cable management tray",
        },
        {
          id: "off-3",
          category: "buy",
          title: "Walnut Monitor Riser + Warm Desk Lamp",
          reason: "Better posture and calm, inviting studio light.",
          estimatedCost: "₹2,400 / $29",
          renterSafe: true,
          pinterestQuery: "walnut monitor riser brass desk lamp",
        },
        {
          id: "off-4",
          category: "buy",
          title: "Adhesive Cork Pinboard + Potted Greenery",
          reason: "Adds warmth and texture with zero nail holes.",
          estimatedCost: "₹1,300 / $16",
          renterSafe: true,
          pinterestQuery: "cork pinboard warm wood home office",
        },
      ],
    },
  },
];

// Bundled, unfurnished room photos for live customization.
export const SAMPLE_ROOMS: SampleRoom[] = [
  {
    id: "photo-living",
    name: "Living Room",
    tag: "Empty · Wood floor",
    beforeImage: "/samples/rooms/living.jpg",
    afterImage: "",
    defaultStyle: "warm-minimal",
    defaultBudget: "mid",
  },
  {
    id: "photo-kitchen",
    name: "Kitchen",
    tag: "Empty · Plumbing points",
    beforeImage: "/samples/rooms/kitchen.jpg",
    afterImage: "",
    defaultStyle: "japandi",
    defaultBudget: "mid",
  },
  {
    id: "photo-bedroom",
    name: "Bedroom",
    tag: "Empty · Wood floor",
    beforeImage: "/samples/rooms/bedroom.jpg",
    afterImage: "",
    defaultStyle: "boho-cozy",
    defaultBudget: "student",
  },
];
