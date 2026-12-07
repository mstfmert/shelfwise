import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/state/settingsStore';

import OnboardingScreen from '@/app/onboarding';

function renderScreen() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <OnboardingScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  useSettingsStore.setState({ onboardingDone: false });
});

describe('OnboardingScreen', () => {
  it('walks through the pages and finishes', async () => {
    await renderScreen();
    expect(screen.getByLabelText('Step 1 of 3')).toBeOnTheScreen();
    expect(screen.getByText('Scan as you put things away')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByLabelText('Step 2 of 3')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByLabelText('Step 3 of 3')).toBeOnTheScreen();
    // The last page has no "Skip", only the button that finishes.
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    expect(useSettingsStore.getState().onboardingDone).toBe(true);
  });

  it('can be skipped from the first page', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
    expect(useSettingsStore.getState().onboardingDone).toBe(true);
  });
});
