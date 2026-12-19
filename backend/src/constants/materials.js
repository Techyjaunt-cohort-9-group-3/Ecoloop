export const PUBLIC_ROLES = ["supplier", "collector", "recycler"];
export const USER_ROLES = [...PUBLIC_ROLES, "admin"];

export const LISTING_STATUSES = ["Active", "Pending", "Completed", "Cancelled"];

export const COLLECTION_STATUSES = [
  "Available",
  "Accepted",
  "In Progress",
  "Collected",
  "Verified",
  "Cancelled",
];

export const DELIVERY_MODES = ["pickup", "dropoff"];

export const PICKUP_MIN_KG = 20;

// PRD FR-08: Virtual points cannot be withdrawn below minimum threshold (e.g. 10 pts = 3,500 Naira)
export const MIN_REDEEM_POINTS = 10;
export const POINTS_TO_NAIRA_RATE = 350;

// PRD Section 10: Proposed Reward Calculation
export const MATERIALS = {
  pet: {
    code: "pet",
    label: "PET Plastic Bottles",
    pointsPerKg: 10,
    pricePerKgNaira: 350,
  },
  cans: {
    code: "cans",
    label: "Aluminium Cans",
    pointsPerKg: 15,
    pricePerKgNaira: 1200,
  },
  "light-alu": {
    code: "light-alu",
    label: "Light Aluminium",
    pointsPerKg: 15,
    pricePerKgNaira: 1500,
  },
  cardboard: {
    code: "cardboard",
    label: "Cartons / Cardboard",
    pointsPerKg: 15,
    pricePerKgNaira: 150,
  },
};

export const MATERIAL_CODES = Object.keys(MATERIALS);

export const REWARD_CATALOG = [
  {
    id: "cash-3500",
    title: "₦3,500 Reward Withdrawal",
    pointsCost: 10,
    nairaValue: 3500,
    category: "Cashout",
  },
  {
    id: "cash-7000",
    title: "₦7,000 Reward Withdrawal",
    pointsCost: 20,
    nairaValue: 7000,
    category: "Cashout",
  },
  {
    id: "eco-bin",
    title: "EcoLoop Sorting Bin Kit",
    pointsCost: 50,
    nairaValue: 17500,
    category: "Merch",
  },
];

/**
 * Compute delivery mode, estimated points (PRD points-per-kg rule), and estimated Naira value.
 */
export function calculateListingEstimates(materialCode, quantityKg) {
  const material = MATERIALS[materialCode];
  if (!material) {
    return null;
  }

  const qty = Number(quantityKg);
  const deliveryMode = qty >= PICKUP_MIN_KG ? "pickup" : "dropoff";
  const estimatedPoints = Math.round(qty * material.pointsPerKg);
  const estimatedPriceNaira = Math.round(qty * material.pricePerKgNaira);

  return {
    materialLabel: material.label,
    deliveryMode,
    estimatedPoints,
    estimatedPriceNaira,
  };
}
