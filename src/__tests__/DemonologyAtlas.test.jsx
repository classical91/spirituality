import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DemonologyAtlas from '../DemonologyAtlas';

beforeEach(() => {
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe('DemonologyAtlas layout', () => {
  it('pairs each sin with its virtue and demon, linked to their articles', async () => {
    render(<DemonologyAtlas initialSection="sins-overview" />);
    const grid = screen.getByRole('heading', { name: 'The Seven at a Glance' }).parentElement;
    const cells = within(grid).getAllByRole('listitem');
    expect(cells).toHaveLength(8);
    const pairs = cells.slice(0, 7).map((c) => within(c).getAllByRole('button').map((b) => b.textContent));
    expect(pairs).toEqual([
      ['Pride', 'Lucifer'], ['Greed', 'Mammon'], ['Lust', 'Asmodeus'], ['Envy', 'Leviathan'],
      ['Gluttony', 'Beelzebub'], ['Wrath', 'Satan'], ['Sloth', 'Belphegor'],
    ]);
    expect(within(cells[0]).getByText('Humility')).toBeTruthy();
    await userEvent.click(within(cells[1]).getByRole('button', { name: 'Mammon' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Mammon' })).toBeTruthy();
  });

  it('keeps the header slim and the search focused while typing from an article', async () => {
    const { container } = render(<DemonologyAtlas initialSection="pride" />);
    const root = container.firstChild;
    expect(root.className).toContain('dm-root-compact');
    const search = screen.getByRole('searchbox', { name: 'Search the Demonology Atlas' });
    await userEvent.type(search, 'oni');
    expect(root.className).toContain('dm-root-compact');
    expect(document.activeElement).toBe(search);
    await userEvent.click(screen.getByRole('button', { name: /Atlas overview/ }));
    expect(root.className).not.toContain('dm-root-compact');
    expect(search.value).toBe('');
  });

  it('keeps the filters behind one button and counts the active ones', async () => {
    render(<DemonologyAtlas />);
    expect(screen.queryByRole('combobox')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tradition' }), 'Japanese');
    expect(screen.getByRole('button', { name: 'Filters (1)' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: 'Filters' })).toBeTruthy();
  });
});
