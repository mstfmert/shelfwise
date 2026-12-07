import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { LocalDate } from '@/domain/dates';
import type { PantryItem } from '@/domain/pantry';
import { useToastStore } from '@/state/toastStore';

import { MonthlyChart } from './MonthlyChart';
import { PantryItemRow } from './PantryItemRow';
import { NovaBadge, NutriScoreBadge } from './ScoreBadges';
import { Snackbar } from './Snackbar';

const today = '2026-12-07' as LocalDate;

function item(overrides: Partial<PantryItem> = {}): PantryItem {
  return {
    id: 7,
    barcode: '5449000000996',
    name: 'Greek yoghurt',
    brand: 'Dairy Co',
    imageUrl: null,
    quantity: 2,
    expiryDate: '2026-12-08' as LocalDate,
    addedAt: '2026-12-01' as LocalDate,
    location: 'fridge',
    priceCents: null,
    state: 'active',
    resolvedAt: null,
    ...overrides,
  };
}

describe('NutriScoreBadge / NovaBadge', () => {
  it('reads the grade as one sentence', async () => {
    await render(<NutriScoreBadge grade="d" />);
    expect(screen.getByLabelText('Nutri-Score D')).toBeOnTheScreen();
  });

  it('says when the score is missing instead of showing an empty badge', async () => {
    await render(<NutriScoreBadge grade={null} />);
    expect(screen.getByLabelText('Nutri-Score not available')).toBeOnTheScreen();
  });

  it('explains the NOVA group in words', async () => {
    await render(<NovaBadge group={4} />);
    expect(screen.getByLabelText('NOVA group 4: ultra-processed food')).toBeOnTheScreen();
  });
});

describe('PantryItemRow', () => {
  const handlers = () => ({ onResolve: jest.fn(), onOpen: jest.fn(), onDelete: jest.fn() });

  it('shows how long the item keeps, where it is, and opens on tap', async () => {
    const h = handlers();
    await render(<PantryItemRow item={item({ location: 'freezer' })} today={today} {...h} />);

    expect(screen.getByText('Expires tomorrow')).toBeOnTheScreen();
    expect(screen.getByText('Freezer · Dairy Co')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('pantry-item-7'));
    expect(h.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
  });

  it('gives screen readers one summary with custom actions instead of the swipe', async () => {
    const h = handlers();
    await render(
      <PantryItemRow item={item({ expiryDate: '2026-12-04' as LocalDate })} today={today} {...h} />,
    );
    const row = screen.getByLabelText(/^Greek yoghurt, quantity 2, Fridge, Expired 3 days ago/);
    expect(row.props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual([
      'markUsed',
      'markWasted',
      'edit',
      'delete',
    ]);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'markWasted' } });
    expect(h.onResolve).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }), 'wasted');
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(h.onDelete).toHaveBeenCalled();
  });
});

describe('MonthlyChart', () => {
  it('describes every month in words', async () => {
    await render(
      <MonthlyChart
        data={[
          { month: '2026-11', used: 4, wasted: 1 },
          { month: '2026-12', used: 2, wasted: 0 },
        ]}
      />,
    );
    expect(screen.getByLabelText('November 2026: 4 used, 1 wasted')).toBeOnTheScreen();
    expect(screen.getByLabelText('December 2026: 2 used, 0 wasted')).toBeOnTheScreen();
  });
});

describe('Snackbar', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await act(() => useToastStore.getState().dismiss());
    jest.useRealTimers();
  });

  it('shows a message with an undo action', async () => {
    const onAction = jest.fn();
    await render(<Snackbar />);
    await act(() =>
      useToastStore.getState().show({ message: 'Milk marked as used', actionLabel: 'Undo', onAction }),
    );

    expect(screen.getByText('Milk marked as used')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Milk marked as used')).toBeNull();
  });
});
