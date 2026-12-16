import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../src/App";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  delete window.gtag;
});

test("the first Guided answer sends calculator_started once per session", () => {
  const gtag = vi.fn();
  window.gtag = gtag;
  render(<App />);
  const started = () => gtag.mock.calls.filter((c) => c[1] === "calculator_started");
  expect(started()).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /Yes, I have a quote/ }));
  expect(started()).toHaveLength(1);
  expect(started()[0][2]).toMatchObject({ mode: "guided", field: "guided.hasQuote" });
  fireEvent.click(screen.getByRole("button", { name: /Yes, I have a quote/ }));
  expect(started()).toHaveLength(1);
});
