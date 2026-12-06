/** Stories of CustomerCard: one story per state, the minimum `gate storybook` asks for. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { CustomerCard } from './customer-card';

const meta = {
  title: 'Components/CustomerCard',
  component: CustomerCard,
  tags: ['autodocs'],
} satisfies Meta<typeof CustomerCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    customer: { id: 1, name: 'Marina Silva', email: 'marina@example.com', company: 'Northwind', status: 'active', createdAt: '2026-03-14T10:00:00.000Z' },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Marina Silva')).toBeVisible();
  },
};

export const Empty: Story = { args: { customer: null, state: 'empty' } };

export const Loading: Story = { args: { state: 'loading' } };

export const Error: Story = {
  args: { state: 'error', errorMessage: 'Could not load customers right now.', onRetry: fn() },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /retry/i }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
};
