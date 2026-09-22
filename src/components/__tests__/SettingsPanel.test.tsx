import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsPanel } from '../SettingsPanel';
import { StoreProvider, useStore } from '../../lib/store';

// Renders the panel against the live store and echoes the stored model id, so
// the assertion is on what was persisted rather than on the input's value.
function Harness() {
  const { state } = useStore();
  const conv = state.conversations[0];
  return (
    <>
      <SettingsPanel conv={conv} />
      <output data-testid="stored-model">{conv.settings.model}</output>
    </>
  );
}

function pasteCustomId(value: string) {
  render(
    <StoreProvider>
      <Harness />
    </StoreProvider>,
  );
  fireEvent.change(screen.getByLabelText(/^Model$/), { target: { value: '__custom__' } });
  fireEvent.change(screen.getByLabelText(/Custom HF id/), { target: { value } });
}

describe('SettingsPanel custom model id', () => {
  beforeEach(() => localStorage.clear());

  it('trims whitespace pasted with the id', () => {
    pasteCustomId('mlx-community/Llama-3.1-8B-Instruct-4bit ');
    expect(screen.getByTestId('stored-model').textContent).toBe(
      'mlx-community/Llama-3.1-8B-Instruct-4bit',
    );
  });
});
