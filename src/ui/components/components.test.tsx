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
  it('shows how long the item keeps and offers the actions as buttons', async () => {
    const onResolve = jest.fn();
    const onDelete = jest.fn();
    await render(<PantryItemRow item={item()} today={today} onResolve={onResolve} onDelete={onDelete} />);

    expect(screen.getByText('Expires tomorrow')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('mark-used-7'));
    expect(onResolve).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }), 'used');
    await fireEvent.press(screen.getByTestId('delete-7'));
    expect(onDelete).toHaveBeenCalled();
  });

  it('gives screen readers one summary with custom actions', async () => {
    const onResolve = jest.fn();
    await render(
      <PantryItemRow
        item={item({ expiryDate: '2026-12-04' as LocalDate })}
        today={today}
        onResolve={onResolve}
        onDelete={jest.fn()}
      />,
    );
    const row = screen.getByLabelText(/^Greek yoghurt, quantity 2, Expired 3 days ago/);
    expect(row.props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual([
      'markUsed',
      'markWasted',
      'delete',
    ]);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'markWasted' } });
    expect(onResolve).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }), 'wasted');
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
