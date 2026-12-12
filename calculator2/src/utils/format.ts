export function aud(n: number, decimals: number = 2): string {
  return n.toLocaleString("en-AU", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function aud0(n: number): string {
  return n.toLocaleString("en-AU", { maximumFractionDigits: 0 });
}

export function pct(n: number, decimals: number = 2): string {
  return `${n.toFixed(decimals)}%`;
}

export function pct0(n: number): string {
  return `${Math.round(n)}%`;
}

/** "a" or "an" before a rate read aloud as a percentage: "an 8.1%", "an 11.0%", "an 18%", "a 9.7%". */
export function articleForPct(rate: number): "a" | "an" {
  const whole = parseInt((Math.abs(rate) * 100).toFixed(1), 10);
  const s = String(whole);
  return s.startsWith("8") || whole === 11 || whole === 18 ? "an" : "a";
}
