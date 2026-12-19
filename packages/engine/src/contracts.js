export const CONTRACT_TYPES = {
  DIGITOVER: { label: "Over", needsBarrier: true, barriers: [0, 8] },
  DIGITUNDER: { label: "Under", needsBarrier: true, barriers: [1, 9] },
  DIGITEVEN: { label: "Even", needsBarrier: false },
  DIGITODD: { label: "Odd", needsBarrier: false },
  DIGITMATCH: { label: "Matches", needsBarrier: true, barriers: [0, 9] },
  DIGITDIFF: { label: "Differs", needsBarrier: true, barriers: [0, 9] },
};

export const lastDigit = (price) => Math.round(price * 100) % 10;

export function winProbability(type, barrier) {
  switch (type) {
    case "DIGITOVER": return (9 - barrier) / 10;
    case "DIGITUNDER": return barrier / 10;
    case "DIGITEVEN":
    case "DIGITODD": return 0.5;
    case "DIGITMATCH": return 0.1;
    case "DIGITDIFF": return 0.9;
    default: throw new Error("Unknown contract type");
  }
}

export function validateContract(type, barrier) {
  const t = CONTRACT_TYPES[type];
  if (!t) return "Unknown contract type";
  if (!t.needsBarrier) return null;
  if (!Number.isInteger(barrier)) return "Barrier must be a digit";
  if (barrier < t.barriers[0] || barrier > t.barriers[1]) {
    return `Barrier must be between ${t.barriers[0]} and ${t.barriers[1]} for ${t.label}`;
  }
  return null;
}

export function isWin(type, barrier, digit) {
  switch (type) {
    case "DIGITOVER": return digit > barrier;
    case "DIGITUNDER": return digit < barrier;
    case "DIGITEVEN": return digit % 2 === 0;
    case "DIGITODD": return digit % 2 === 1;
    case "DIGITMATCH": return digit === barrier;
    case "DIGITDIFF": return digit !== barrier;
    default: return false;
  }
}

export function quotePayout(type, barrier, stake, houseEdge) {
  return Math.round(((stake * (1 - houseEdge)) / winProbability(type, barrier)) * 100) / 100;
}

export function describeContract(type, barrier) {
  const t = CONTRACT_TYPES[type];
  return t.needsBarrier ? `${t.label} ${barrier}` : t.label;
}
