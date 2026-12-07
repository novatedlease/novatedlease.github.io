import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  COFFEE_NUDGE_MIN_ACTIVE_MS,
  COFFEE_NUDGE_MIN_CHANGES,
  COFFEE_NUDGE_SHOWN_KEY,
  COFFEE_NUDGE_VARIANT_KEY,
  _resetInputChangeCountForTests,
  coffeeNudgeVariant,
  resetCoffeeNudgeVariantForTests,
  getInputChangeCount,
  noteInputChange,
  shouldShowCoffeeNudge,
  subscribeInputChanges,
} from "../src/state/engagement";
import { useCoffeeNudge } from "../src/hooks/useCoffeeNudge";
import { CoffeeNudgeModal } from "../src/components/CoffeeNudgeModal";

describe("engagement counter", () => {
  beforeEach(() => _resetInputChangeCountForTests());

  test("counts distinct fields (not keystrokes) and notifies subscribers", () => {
    const seen: number[] = [];
    const unsub = subscribeInputChanges((n) => seen.push(n));
    noteInputChange("driveawayCost"); // "6"
    noteInputChange("driveawayCost"); // "65"
    noteInputChange("driveawayCost"); // "650" — same field, no new count
    noteInputChange("totalTaxableIncome");
    unsub();
    noteInputChange("leaseDurationYears");
    expect(getInputChangeCount()).toBe(3);
    expect(seen).toEqual([1, 2]);
  });

  test("shouldShowCoffeeNudge requires both thresholds and not-already-shown", () => {
    const t = COFFEE_NUDGE_MIN_ACTIVE_MS;
    const c = COFFEE_NUDGE_MIN_CHANGES;
    expect(shouldShowCoffeeNudge({ activeMs: t, changes: c, alreadyShown: false })).toBe(true);
    expect(shouldShowCoffeeNudge({ activeMs: t - 1, changes: c, alreadyShown: false })).toBe(false);
    expect(shouldShowCoffeeNudge({ activeMs: t, changes: c - 1, alreadyShown: false })).toBe(false);
    expect(shouldShowCoffeeNudge({ activeMs: t * 10, changes: c * 10, alreadyShown: true })).toBe(false);
  });
});

function Harness(props: { paused?: boolean }) {
  const { open, close } = useCoffeeNudge({ paused: props.paused });
  return open ? <CoffeeNudgeModal onClose={close} /> : <div data-testid="closed" />;
}

describe("useCoffeeNudge + CoffeeNudgeModal", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    _resetInputChangeCountForTests();
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  test("does not open before the time threshold even with many changes", () => {
    render(<Harness />);
    act(() => {
      for (let i = 0; i < 10; i++) noteInputChange(`f${i}`);
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS - 10_000);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("does not open after the time threshold with fewer than 4 distinct fields", () => {
    render(<Harness />);
    act(() => {
      for (let i = 0; i < COFFEE_NUDGE_MIN_CHANGES - 1; i++) noteInputChange(`f${i}`);
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS + 10_000);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("opens once both thresholds are met, sets the localStorage flag, and dismisses", () => {
    render(<Harness />);
    act(() => {
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => {
      for (let i = 0; i < COFFEE_NUDGE_MIN_CHANGES; i++) noteInputChange(`f${i}`);
    });
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("a coffee is genuinely appreciated");
    expect(window.localStorage.getItem(COFFEE_NUDGE_SHOWN_KEY)).toBe("1");
    const link = screen.getByRole("link", { name: /buy me a coffee/i });
    expect(link.getAttribute("href")).toBe("https://buymeacoffee.com/changyang1230");

    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("does not open when only one field is edited many times (keystrokes)", () => {
    render(<Harness />);
    act(() => {
      for (let i = 0; i < 30; i++) noteInputChange("driveawayCost");
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS + 10_000);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("never opens again once the flag is set", () => {
    window.localStorage.setItem(COFFEE_NUDGE_SHOWN_KEY, "1");
    render(<Harness />);
    act(() => {
      for (let i = 0; i < 20; i++) noteInputChange(`f${i}`);
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS * 3);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("defers while paused (tour open) and shows when unpaused", () => {
    const { rerender } = render(<Harness paused />);
    act(() => {
      for (let i = 0; i < COFFEE_NUDGE_MIN_CHANGES; i++) noteInputChange(`f${i}`);
      vi.advanceTimersByTime(COFFEE_NUDGE_MIN_ACTIVE_MS + 10_000);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Harness paused={false} />);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("CoffeeNudgeModal: Tesla referral", () => {
  afterEach(cleanup);

  test("offers the Tesla referral alongside the coffee, and tracks the click", () => {
    const events: [string, Record<string, unknown>][] = [];
    window.gtag = (_kind: string, name: string, params: Record<string, unknown>) => {
      events.push([name, params]);
    };
    let reason = "";
    render(<CoffeeNudgeModal onClose={(r) => (reason = r)} context={{ mode: "guided", guided_path: "quote" }} />);
    const link = screen.getByRole("link", { name: "Use the Tesla referral link" });
    expect(link.getAttribute("href")).toBe("https://ts.la/david51680");
    expect(screen.getByText(/\$350 discount/)).toBeTruthy();
    fireEvent.click(link);
    expect(reason).toBe("tesla_clicked");
    expect(events.map(([n]) => n)).toEqual(["coffee_nudge_tesla_clicked", "support_link_click"]);
    expect(events[0][1]).toMatchObject({ mode: "guided", guided_path: "quote" });
    expect(events[1][1]).toMatchObject({ link_label: "tesla_referral", ui_from: "coffee_nudge" });
    delete window.gtag;
  });
});

describe("CoffeeNudgeModal: wording test (a/b)", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(COFFEE_NUDGE_VARIANT_KEY);
    resetCoffeeNudgeVariantForTests();
    delete window.gtag;
  });

  function renderWith(variant: "a" | "b") {
    window.localStorage.setItem(COFFEE_NUDGE_VARIANT_KEY, variant);
    resetCoffeeNudgeVariantForTests();
    const events: [string, Record<string, unknown>][] = [];
    window.gtag = (_kind: string, name: string, params: Record<string, unknown>) => {
      events.push([name, params]);
    };
    render(<CoffeeNudgeModal onClose={() => {}} context={{ mode: "advanced", guided_path: "" }} />);
    return events;
  }

  test("version a is the original wording", () => {
    renderWith("a");
    expect(screen.queryByText(/More than 150 readers/)).toBeNull();
  });

  test("version b adds the social-proof line, and clicks are counted per version", () => {
    const events = renderWith("b");
    expect(screen.getByText(/More than 150 readers have already bought one to keep it free\./)).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: /Buy me a coffee/ }));
    const names = events.map(([n]) => n);
    expect(names).toContain("coffee_nudge_clicked_b");
    expect(events.find(([n]) => n === "coffee_nudge_clicked")![1]).toMatchObject({ variant: "b" });
  });

  test("a browser keeps its assigned version", () => {
    resetCoffeeNudgeVariantForTests();
    window.localStorage.removeItem(COFFEE_NUDGE_VARIANT_KEY);
    const first = coffeeNudgeVariant();
    resetCoffeeNudgeVariantForTests();
    expect(coffeeNudgeVariant()).toBe(first);
    expect(window.localStorage.getItem(COFFEE_NUDGE_VARIANT_KEY)).toBe(first);
  });
});
