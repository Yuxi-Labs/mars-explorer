import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import CommandBuilder from '../CommandBuilder';

describe('CommandBuilder', () => {
  it('requires mandatory parameters before enabling execution', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<CommandBuilder onSubmit={onSubmit} />);

    const commandSelector = screen.getByLabelText(/select command/i);
    await user.selectOptions(commandSelector, 'MOVE');

    const executeButton = screen.getByRole('button', { name: /execute command/i });
    expect(executeButton).toBeDisabled();

    const latitudeInput = screen.getByLabelText(/latitude/i);
    const longitudeInput = screen.getByLabelText(/longitude/i);

    await user.type(latitudeInput, '18.4451');
    await user.type(longitudeInput, '77.4509');

    expect(executeButton).toBeEnabled();
  });

  it('shows confirmation dialog before submitting the command', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<CommandBuilder onSubmit={onSubmit} />);

    const commandSelector = screen.getByLabelText(/select command/i);
    await user.selectOptions(commandSelector, 'STATUS');

    const executeButton = screen.getByRole('button', { name: /execute command/i });
    expect(executeButton).toBeEnabled();

    await user.click(executeButton);

    expect(screen.getByRole('heading', { name: /confirm command execution/i })).toBeInTheDocument();

    const confirmButton = screen.getByRole('button', { name: /confirm & execute/i });
    await user.click(confirmButton);

    expect(onSubmit).toHaveBeenCalledWith({ command: 'STATUS' });
  });
});
