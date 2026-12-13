import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MoneyInput from './MoneyInput';
import ConfirmModal from './ConfirmModal';
import Toast from './Toast';
import { toast } from './toastEvent';

describe('MoneyInput', () => {
  it('is labelled and reports valid numbers', async () => {
    const onValid = vi.fn();
    render(<MoneyInput label="Salary" value={100} onValid={onValid} symbol="$" />);
    const input = screen.getByLabelText('Salary');
    await userEvent.clear(input);
    await userEvent.type(input, '250');
    expect(onValid).toHaveBeenLastCalledWith(250);
  });

  it('shows an error and does not report invalid values', async () => {
    const onValid = vi.fn();
    render(<MoneyInput label="Salary" value={100} onValid={onValid} />);
    const input = screen.getByLabelText('Salary');
    await userEvent.clear(input);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an amount');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    onValid.mockClear();
    await userEvent.type(input, '-5');
    expect(screen.getByRole('alert')).toHaveTextContent('Must be at least 0');
    expect(onValid).not.toHaveBeenCalled();
  });
});

describe('ConfirmModal', () => {
  it('renders nothing when closed', () => {
    render(<ConfirmModal isOpen={false} title="T" message="M" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('calls confirm, cancel and closes on Escape', async () => {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    render(<ConfirmModal isOpen title="Reset?" message="Sure?" confirmText="Yes" onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole('dialog', { name: 'Reset?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});

describe('Toast', () => {
  it('shows a message when toast() is called', () => {
    render(<Toast />);
    act(() => toast('Saved!', 'success'));
    expect(screen.getByRole('status')).toHaveTextContent('Saved!');
  });
});
