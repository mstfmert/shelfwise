import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { extractTextFromImage } from 'expo-text-extractor';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { toLocalDate } from '@/domain/dates';
import { useDateScanStore } from '@/state/dateScanStore';

import ScanDateScreen from '@/app/scan-date';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const mockPermission = { granted: true, canAskAgain: true };
const mockTakePicture = jest.fn(async () => ({ uri: 'file:///data/cache/Camera/photo%201.jpg' }));
jest.mock('expo-camera', () => {
  const { forwardRef: mockForwardRef, useImperativeHandle: mockUseImperativeHandle } =
    jest.requireActual('react');
  return {
    CameraView: mockForwardRef((_props: object, ref: unknown) => {
      mockUseImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
      return null;
    }),
    useCameraPermissions: () => [mockPermission, jest.fn()],
  };
});

const mockPicked: { uri: string | null } = { uri: null };
const mockDeleted: string[] = [];
jest.mock('expo-file-system', () => ({
  File: class {
    mockUri: string;
    constructor(mockUri: string) {
      this.mockUri = mockUri;
    }
    delete() {
      mockDeleted.push(this.mockUri);
    }
    static async pickFileAsync() {
      const mockUri = mockPicked.uri;
      return mockUri === null
        ? { canceled: true, result: null }
        : { canceled: false, result: { uri: mockUri } };
    }
  },
}));

const read = jest.mocked(extractTextFromImage);
const today = toLocalDate(new Date());
const nextYear = Number(today.slice(0, 4)) + 1;

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 400, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      {children}
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPermission.granted = true;
  mockPicked.uri = null;
  mockDeleted.length = 0;
  useDateScanStore.setState({ picked: null });
});

describe('ScanDateScreen', () => {
  it('reads the date off a photo and hands the chosen one back', async () => {
    read.mockResolvedValueOnce(['Nutella 400 g', `PROD 01.01.${nextYear - 1}`, `EXP 15.06.${nextYear}`]);
    await render(<ScanDateScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Read date' }));
    });

    // The camera's file:// URI loses its scheme for the native module.
    expect(read).toHaveBeenCalledWith('/data/cache/Camera/photo 1.jpg');
    // The photo is deleted once it has been read.
    expect(mockDeleted).toEqual(['file:///data/cache/Camera/photo%201.jpg']);
    expect(await screen.findByText('Is this the date?')).toBeOnTheScreen();
    const choice = screen.getByRole('button', { name: new RegExp(`^Use .*${nextYear}`) });
    expect(screen.getByText(`Read as “15.06.${nextYear}”`)).toBeOnTheScreen();

    await fireEvent.press(choice);
    expect(useDateScanStore.getState().picked).toBe(`${nextYear}-06-15`);
    expect(router.back).toHaveBeenCalled();
  });

  it('reads a photo chosen from the phone', async () => {
    mockPicked.uri = 'content://media/picked.jpg';
    read.mockResolvedValueOnce([`MHD 06/${nextYear}`]);
    await render(<ScanDateScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));
    });

    expect(read).toHaveBeenCalledWith('content://media/picked.jpg');
    // A photo from the gallery is the user's own and stays.
    expect(mockDeleted).toEqual([]);
    expect(await screen.findByText(`Read as “06/${nextYear}”, end of that month`)).toBeOnTheScreen();
  });

  it('says so when no date is found', async () => {
    read.mockResolvedValueOnce(['Net 500 g', 'Ingredients: hazelnuts']);
    await render(<ScanDateScreen />, { wrapper });

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Read date' }));
    });

    expect(await screen.findByText('No date found')).toBeOnTheScreen();
    expect(useDateScanStore.getState().picked).toBeNull();
  });

  it('asks for the camera, but still offers a photo', async () => {
    mockPermission.granted = false;
    await render(<ScanDateScreen />, { wrapper });
    expect(screen.getByText('Camera access needed')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Read date' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeOnTheScreen();
  });

  it('does nothing when the photo picker is closed', async () => {
    await render(<ScanDateScreen />, { wrapper });
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Read date' })).toBeEnabled());
    expect(read).not.toHaveBeenCalled();
  });
});
