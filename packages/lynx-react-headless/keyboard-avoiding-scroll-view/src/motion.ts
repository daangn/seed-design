/**
 * Duration (ms) for the Footer and Content to move down when the keyboard closes.
 * @internal
 */
export const KEYBOARD_CLOSE_DURATION_MS = 300;

/**
 * Curve of native-screen Content movement when the iOS keyboard closes. Fitted to two closes in
 * an iOS app recording (60fps), with a progress RMS error of 1.2%. Shared by the Footer and
 * spacer when the keyboard closes.
 * @internal
 */
export const KEYBOARD_CLOSE_TIMING = `${KEYBOARD_CLOSE_DURATION_MS / 1000}s cubic-bezier(0.25, 0.05, 0.15, 1)`;
