export type CategoryGroup =
  | "Home Repairs"
  | "Appliances"
  | "Daily Help"
  | "Construction & Decor"
  | "Shifting & Misc";

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  localName: string;
  group: CategoryGroup;
  description: string;
  subServices: string[];
  searchKeywords: string[];
  iconName: string;
  startingPrice: number;
  isPopular: boolean;
}

export const CATEGORY_GROUPS: CategoryGroup[] = [
  "Home Repairs",
  "Appliances",
  "Daily Help",
  "Construction & Decor",
  "Shifting & Misc",
];

export const CATEGORIES: CategoryItem[] = [
  // 1. Home Repairs
  {
    id: "electrician",
    slug: "electrician",
    name: "Electrician",
    localName: "Bijli Mistri",
    group: "Home Repairs",
    description: "Complete house wiring, switchboard fix, MCB tripping, fan, light, and inverter installation.",
    subServices: ["Wiring & MCB Repair", "Fan & Lights Setup", "Inverter Installation"],
    searchKeywords: [
      "electrician",
      "bijli",
      "mistri",
      "wiring",
      "light",
      "fan",
      "switchboard",
      "inverter",
      "short circuit",
      "board",
      "power",
      "bijli wala",
    ],
    iconName: "Zap",
    startingPrice: 149,
    isPopular: true,
  },
  {
    id: "plumber",
    slug: "plumber",
    name: "Plumber",
    localName: "Nal / Pipe Mistri",
    group: "Home Repairs",
    description: "Leakage repair, water tank clean, tap fitting, toilet & basin repair, and water motor setup.",
    subServices: ["Tap & Pipe Leakage", "Water Motor Fitting", "Sanitary & Toilet Fix"],
    searchKeywords: [
      "plumber",
      "nal",
      "pipe",
      "paani",
      "leakage",
      "tap",
      "tonti",
      "motor",
      "sanitary",
      "tanki",
      "tank",
      "basin",
      "nal mistri",
    ],
    iconName: "Wrench",
    startingPrice: 149,
    isPopular: true,
  },
  {
    id: "carpenter",
    slug: "carpenter",
    name: "Carpenter",
    localName: "Badhai Mistri",
    group: "Home Repairs",
    description: "Door & lock repair, modular kitchen woodwork, customized furniture, and almirah repair.",
    subServices: ["Door & Lock Fix", "Furniture Assembly", "Custom Woodwork"],
    searchKeywords: [
      "carpenter",
      "badhai",
      "furniture",
      "door",
      "lock",
      "wood",
      "lakdi",
      "almirah",
      "kabad",
      "bed",
      "table",
      "darwaza",
      "chaukhat",
    ],
    iconName: "Hammer",
    startingPrice: 199,
    isPopular: false,
  },

  // 2. Appliances
  {
    id: "ac-repair",
    slug: "ac-repair",
    name: "AC & Cooler Technician",
    localName: "AC & Cooler Mistri",
    group: "Appliances",
    description: "Split & window AC deep jet servicing, gas filling, PCB fix, cooler motor & pad replacement.",
    subServices: ["AC Jet Servicing", "AC Gas Refill", "Cooler Repair & Pads"],
    searchKeywords: [
      "ac",
      "air conditioner",
      "cooler",
      "gas refill",
      "cooling",
      "ac service",
      "hawa",
      "servicing",
      "split ac",
      "window ac",
      "cooler motor",
    ],
    iconName: "Snowflake",
    startingPrice: 299,
    isPopular: true,
  },
  {
    id: "ro-repair",
    slug: "ro-repair",
    name: "RO & Water Purifier",
    localName: "Water Purifier Service",
    group: "Appliances",
    description: "Filter replacement, membrane service, leakage fix, and TDS calibration for all RO brands.",
    subServices: ["Filter & Candle Change", "RO Membrane Replace", "TDS Calibration"],
    searchKeywords: [
      "ro",
      "water purifier",
      "filter",
      "purifier",
      "kent",
      "aquaguard",
      "paani filter",
      "tds",
      "membrane",
      "candle",
      "clean water",
    ],
    iconName: "Droplets",
    startingPrice: 199,
    isPopular: true,
  },
  {
    id: "appliance-repair",
    slug: "appliance-repair",
    name: "Appliance Repair",
    localName: "Fridge & Washing Machine",
    group: "Appliances",
    description: "Single/double door fridge cooling, washing machine spin drum fix, microwave, and geyser repair.",
    subServices: ["Refrigerator Cooling Fix", "Washing Machine Drum", "Geyser Repair"],
    searchKeywords: [
      "fridge",
      "refrigerator",
      "washing machine",
      "geyser",
      "microwave",
      "appliance",
      "dryer",
      "heater",
      "chulha",
      "oven",
      "mixie",
    ],
    iconName: "Tv",
    startingPrice: 249,
    isPopular: false,
  },

  // 3. Daily Help
  {
    id: "house-maid",
    slug: "house-maid",
    name: "House Maid",
    localName: "Kaamwali Bai",
    group: "Daily Help",
    description: "Reliable daily sweeping, mopping, utensil dishwashing, dusting, and household chores.",
    subServices: ["Jhadu & Pocha", "Utensil Washing", "Dusting & Laundry"],
    searchKeywords: [
      "maid",
      "house maid",
      "kaamwali",
      "bai",
      "jhadu",
      "pocha",
      "bartan",
      "safai",
      "helper",
      "dhona",
      "safaiwali",
      "maid service",
    ],
    iconName: "Sparkles",
    startingPrice: 1999,
    isPopular: true,
  },
  {
    id: "cook",
    slug: "cook",
    name: "Home Cook",
    localName: "Rasoiya / Maharaj",
    group: "Daily Help",
    description: "Hygienic fresh home-cooked North & South Indian meals, hot phulkas, and party catering.",
    subServices: ["Daily Home Meals", "Roti & Sabzi Making", "Party & Event Catering"],
    searchKeywords: [
      "cook",
      "rasoiya",
      "khana",
      "chef",
      "maharaj",
      "roti",
      "meal",
      "kitchen",
      "cooking",
      "chulha",
      "halwai",
      "sabzi",
    ],
    iconName: "UtensilsCrossed",
    startingPrice: 2499,
    isPopular: true,
  },
  {
    id: "cleaning",
    slug: "cleaning",
    name: "Home Deep Cleaning",
    localName: "Deep Safai Service",
    group: "Daily Help",
    description: "Intense bathroom descaling, kitchen chimney degreasing, sofa shampooing, and floor buffing.",
    subServices: ["Bathroom Descaling", "Kitchen Degreasing", "Sofa & Carpet Wash"],
    searchKeywords: [
      "cleaning",
      "deep clean",
      "bathroom",
      "sofa",
      "carpet",
      "safai",
      "floor scrubbing",
      "chimney",
      "tile cleaning",
      "sanitization",
    ],
    iconName: "ShieldCheck",
    startingPrice: 499,
    isPopular: false,
  },

  // 4. Construction & Decor
  {
    id: "painter",
    slug: "painter",
    name: "Painter",
    localName: "Putty & Paint Mistri",
    group: "Construction & Decor",
    description: "Interior & exterior wall painting, waterproof putty application, texture design, and touch-ups.",
    subServices: ["Interior Wall Painting", "Waterproof Putty Coat", "Exterior Texture Paint"],
    searchKeywords: [
      "painter",
      "paint",
      "putty",
      "rangai",
      "color",
      "wall paint",
      "distemper",
      "waterproofing",
      "chuna",
      "texture",
      "asian paints",
    ],
    iconName: "Paintbrush",
    startingPrice: 350,
    isPopular: true,
  },
  {
    id: "mason",
    slug: "mason",
    name: "Mason",
    localName: "Rajmistri / Thekedar",
    group: "Construction & Decor",
    description: "Brick masonry, wall plaster, floor tile and marble laying, boundary walls, and house repair.",
    subServices: ["Brickwork & Plaster", "Tile & Marble Laying", "Boundary Wall & Repair"],
    searchKeywords: [
      "mason",
      "rajmistri",
      "plaster",
      "tile",
      "cement",
      "eent",
      "chuna",
      "thekedar",
      "marble",
      "pathar",
      "mistri",
      "chhanv",
    ],
    iconName: "HardHat",
    startingPrice: 600,
    isPopular: false,
  },
  {
    id: "welder",
    slug: "welder",
    name: "Welder & Fabricator",
    localName: "Iron & Steel Mistri",
    group: "Construction & Decor",
    description: "Iron main gates, window grills, rolling shutter repair, tin shed, and stainless steel railings.",
    subServices: ["Iron Gate & Grills", "Rolling Shutter Repair", "Shed & Steel Railing"],
    searchKeywords: [
      "welder",
      "welding",
      "loha",
      "iron",
      "grill",
      "gate",
      "shutter",
      "fabricator",
      "steel",
      "lohar",
      "shed",
      "railing",
    ],
    iconName: "Flame",
    startingPrice: 250,
    isPopular: false,
  },

  // 5. Shifting & Misc
  {
    id: "shifting",
    slug: "shifting",
    name: "Loader & Shifting Helper",
    localName: "Saman Uthane Wala / Majdoor",
    group: "Shifting & Misc",
    description: "Safe household luggage loading/unloading, furniture shifting, and energetic local porters.",
    subServices: ["House Shifting Help", "Luggage Loading/Unload", "Furniture Relocation"],
    searchKeywords: [
      "loader",
      "shifting",
      "porter",
      "majdoor",
      "labour",
      "saman",
      "packing",
      "tempo helper",
      "thela",
      "kuli",
      "hamal",
    ],
    iconName: "Truck",
    startingPrice: 300,
    isPopular: false,
  },
  {
    id: "gardener",
    slug: "gardener",
    name: "Gardener",
    localName: "Mali Bhai",
    group: "Shifting & Misc",
    description: "Lawn mowing, flower pruning, seasonal potting soil renewal, fertilizing, and terrace gardens.",
    subServices: ["Lawn Grass Cutting", "Plant Pruning & Care", "Potting Soil & Khad"],
    searchKeywords: [
      "gardener",
      "mali",
      "bagicha",
      "plants",
      "lawn",
      "gamla",
      "grass",
      "tree",
      "khad",
      "paudha",
      "bagwani",
    ],
    iconName: "Trees",
    startingPrice: 250,
    isPopular: false,
  },
  {
    id: "driver",
    slug: "driver",
    name: "Driver on Demand",
    localName: "Private Gaadi Driver",
    group: "Shifting & Misc",
    description: "Verified chauffeurs for local city driving, outstation highway trips, party nights, and monthly hire.",
    subServices: ["Local City Travel", "Outstation Highway", "Monthly Personal Driver"],
    searchKeywords: [
      "driver",
      "car driver",
      "chauffeur",
      "gaadi",
      "outstation",
      "cab driver",
      "private driver",
      "night driver",
      "hourly driver",
    ],
    iconName: "Car",
    startingPrice: 400,
    isPopular: true,
  },
  {
    id: "cctv-technician",
    slug: "cctv-technician",
    name: "CCTV & Wi-Fi Technician",
    localName: "Camera & Net Mistri",
    group: "Shifting & Misc",
    description: "HD security camera setup, DVR/NVR online viewing, fiber optic routers, and Wi-Fi mesh networking.",
    subServices: ["CCTV Camera Setup", "DVR / NVR Online Config", "Wi-Fi Router Setup"],
    searchKeywords: [
      "cctv",
      "camera",
      "wifi",
      "internet",
      "router",
      "dvr",
      "security camera",
      "fiber",
      "lan",
      "network",
      "camera wala",
    ],
    iconName: "Wifi",
    startingPrice: 299,
    isPopular: false,
  },
];

export function getCategoryBySlug(slug: string): CategoryItem | undefined {
  const normalized = slug.toLowerCase().trim();
  return CATEGORIES.find(
    (c) => c.slug.toLowerCase() === normalized || c.id.toLowerCase() === normalized
  );
}

/**
 * Filter categories by vernacular search term and group
 */
export function filterCategories(
  categories: CategoryItem[],
  query: string,
  selectedGroup: string
): CategoryItem[] {
  const q = query.trim().toLowerCase();

  return categories.filter((cat) => {
    // 1. Group match
    if (selectedGroup === "Popular") {
      if (!cat.isPopular) return false;
    } else if (selectedGroup !== "All" && cat.group !== selectedGroup) {
      return false;
    }

    // 2. Query match (English + Hinglish + Local Name + SubServices)
    if (!q) return true;

    if (cat.name.toLowerCase().includes(q)) return true;
    if (cat.localName.toLowerCase().includes(q)) return true;
    if (cat.description.toLowerCase().includes(q)) return true;
    if (cat.group.toLowerCase().includes(q)) return true;
    if (cat.subServices.some((s) => s.toLowerCase().includes(q))) return true;
    if (cat.searchKeywords.some((k) => k.toLowerCase().includes(q))) return true;

    return false;
  });
}
