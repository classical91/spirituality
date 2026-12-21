// Click-through tests for the Sacred Moral & Mythic Atlas: section navigation,
// table view, sorting, filters, source labels, dialogs and CSV export.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BibleConceptAtlas from "../BibleConceptAtlas";

beforeEach(() => {
  window.scrollTo = vi.fn();
  window.localStorage.clear();
});

afterEach(cleanup);

const sectionNav = () => screen.getAllByRole("navigation", { name: "Atlas sections" })[0];

// Body rows of the (desktop) table; the phone card list holds the same rows.
const tableRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

async function openTable(user) {
  await user.click(screen.getByRole("button", { name: "Table" }));
  return screen.getByRole("table");
}

describe("section navigation", () => {
  it("asks the router for the section's URL when there is one", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<BibleConceptAtlas onNavigate={onNavigate} />);
    await user.click(within(sectionNav()).getByRole("button", { name: /Virtues/ }));
    expect(onNavigate).toHaveBeenCalledWith("biblical", { section: "virtues" });
  });

  it("switches sections locally without a router", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas />);
    await user.click(within(sectionNav()).getByRole("button", { name: /Virtues/ }));
    expect(screen.getByRole("heading", { name: "Virtues as antidotes" })).toBeTruthy();
  });

  it("opens a deep-linked section", () => {
    render(<BibleConceptAtlas initialSection="timeline" />);
    expect(screen.getByRole("heading", { name: "Timeline of the traditions" })).toBeTruthy();
  });
});

describe("table view", () => {
  it("remembers the table view across sections", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<BibleConceptAtlas initialSection="sins" />);
    await openTable(user);
    unmount();
    render(<BibleConceptAtlas initialSection="virtues" />);
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Table" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("sorts by a column, then reverses, then restores the original order", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="sins" />);
    const table = await openTable(user);
    const firstSin = () => within(tableRows()[0]).getAllByRole("cell")[0].textContent;
    expect(firstSin()).toBe("Pride");

    const antidote = within(table).getByRole("button", { name: /Antidote/ });
    await user.click(antidote);
    expect(within(tableRows()[0]).getAllByRole("cell")[2].textContent).toBe("Charity");
    expect(antidote.closest("th").getAttribute("aria-sort")).toBe("ascending");

    await user.click(antidote);
    expect(within(tableRows()[0]).getAllByRole("cell")[2].textContent).toBe("Temperance");

    await user.click(antidote);
    expect(firstSin()).toBe("Pride");
  });

  it("sorts from the phone Sort menu, which drives the same order as the headers", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="sins" />);
    const table = await openTable(user);
    const menu = screen.getByRole("combobox", { name: "Sort" });
    const antidote = () => within(tableRows()[0]).getAllByRole("cell")[2].textContent;

    await user.selectOptions(menu, "Antidote, ascending");
    expect(antidote()).toBe("Charity");
    expect(within(table).getByRole("button", { name: /Antidote/ }).closest("th").getAttribute("aria-sort")).toBe("ascending");
    await user.selectOptions(menu, "Antidote, descending");
    expect(antidote()).toBe("Temperance");
    await user.selectOptions(menu, "Original order");
    expect(within(tableRows()[0]).getAllByRole("cell")[0].textContent).toBe("Pride");
  });

  it("shows each row's source type", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="inferno" />);
    await openTable(user);
    for (const row of tableRows()) expect(within(row).getByText("Literature")).toBeTruthy();
  });
});

describe("filters", () => {
  it("filters angels by canonical status and clears again", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="angels" />);
    await openTable(user);
    const total = tableRows().length;

    await user.selectOptions(screen.getByRole("combobox", { name: "Canonical status" }), "Named in the Quran");
    const names = tableRows().map((row) => within(row).getAllByRole("cell")[0].textContent);
    expect(names.sort()).toEqual(["Jibril", "Mikail"]);
    expect(screen.getByText(`Showing 2 of ${total}`)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(tableRows()).toHaveLength(total);
  });

  it("filters virtues by family in card view", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="virtues" />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Family" }), "Cardinal");
    const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles.sort()).toEqual(["Fortitude", "Justice", "Prudence", "Temperance"]);
  });

  it("combines search and filters, with a message when nothing matches", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="timeline" />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Source type" }), "literature");
    expect(tableRows().map((row) => within(row).getAllByRole("cell")[1].textContent)).toEqual([
      "Prudentius, Psychomachia",
      "Dante, Inferno",
      "John Milton, Paradise Lost",
    ]);
    await user.type(screen.getByRole("textbox", { name: /Search/ }), "zohar");
    expect(screen.getByText(/No entries match/)).toBeTruthy();
  });
});

describe("dialogs", () => {
  it("opens an entry with its source, traps focus and restores it on Escape", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="sins" />);
    await openTable(user);
    const opener = within(tableRows()[0]).getByRole("button", { name: "Pride" });
    await user.click(opener);

    const dialog = screen.getByRole("dialog", { name: "Pride" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(within(dialog).getByText("Later religious tradition")).toBeTruthy();
    expect(within(dialog).getByText(/Gregory the Great/)).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("closes only the prayer dialog when it is stacked over an entry", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="sins" />);
    await user.click(screen.getByRole("heading", { name: "Pride" }));
    const detail = screen.getByRole("dialog", { name: "Pride" });
    await user.click(within(detail).getByRole("button", { name: "✦ Pray" }));
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    await user.keyboard("{Escape}");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("opens the covering section from a timeline row", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<BibleConceptAtlas initialSection="timeline" onNavigate={onNavigate} />);
    await user.click(within(screen.getByRole("table")).getByRole("button", { name: "Dante, Inferno" }));
    expect(onNavigate).toHaveBeenCalledWith("biblical", { section: "inferno" });
  });
});

describe("CSV export", () => {
  it("downloads the visible rows", async () => {
    const user = userEvent.setup();
    const created = [];
    URL.createObjectURL = vi.fn((blob) => {
      created.push(blob);
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<BibleConceptAtlas initialSection="commandments" />);
    await openTable(user);
    await user.click(screen.getByRole("button", { name: /Download CSV/ }));

    expect(click).toHaveBeenCalledTimes(1);
    const text = await created[0].text();
    const lines = text.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(lines[0]).toBe("No.,Commandment,Scripture,Virtue,Linked sin,In plain words,Source");
    expect(lines).toHaveLength(11);
    expect(lines[1]).toContain("No other gods before God");
    expect(lines[1].endsWith(",Scripture")).toBe(true);
    click.mockRestore();
  });
});

describe("Infernal Codex directory", () => {
  it("lists entries in a table and opens one as a card", async () => {
    const user = userEvent.setup();
    render(<BibleConceptAtlas initialSection="infernal-codex" />);
    await waitFor(() => screen.getByRole("heading", { name: /Infernal & Mythic Codex/ }));
    Element.prototype.scrollIntoView = vi.fn();
    await openTable(user);
    expect(tableRows().length).toBeGreaterThan(100);
    await user.click(within(screen.getByRole("table")).getByRole("button", { name: "Agares" }));
    expect(screen.queryByRole("table")).toBeNull();
  });
});
