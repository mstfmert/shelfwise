import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import ScanScreen from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useIsFocused: () => true,
}));

jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [{ granted: false, canAskAgain: true }, jest.fn()],
}));

const mockNetInfo = { isConnected: true as boolean | null };
jest.mock('@react-native-community/netinfo', () => ({ useNetInfo: () => mockNetInfo }));

beforeEach(() => {
  jest.clearAllMocks();
  mockNetInfo.isConnected = true;
});

describe('ScanScreen', () => {
  it('asks for camera access before showing the camera', async () => {
    await render(<ScanScreen />);
    expect(screen.getByText('Camera access needed')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Allow camera' })).toBeOnTheScreen();
  });

  it('opens the product for a valid typed barcode', async () => {
    await render(<ScanScreen />);
    await fireEvent.changeText(screen.getByLabelText('Barcode number'), '5449 0000 00996');
    await fireEvent.press(screen.getByRole('button', { name: 'Look up' }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/product/[barcode]',
      params: { barcode: '5449000000996' },
    });
    // The field is cleared so the next code does not get appended to this one.
    expect(screen.getByLabelText('Barcode number').props.value).toBe('');
  });

  it('explains a wrong check digit instead of searching', async () => {
    await render(<ScanScreen />);
    await fireEvent.changeText(screen.getByLabelText('Barcode number'), '5449000000997');
    await fireEvent.press(screen.getByRole('button', { name: 'Look up' }));

    expect(screen.getByText(/not a valid barcode/)).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('tells the user when the device is offline', async () => {
    mockNetInfo.isConnected = false;
    await render(<ScanScreen />);
    expect(screen.getByText(/You are offline/)).toBeOnTheScreen();
  });
});
