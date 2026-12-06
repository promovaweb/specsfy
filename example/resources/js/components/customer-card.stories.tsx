/** Stories of CustomerCard, created by specsfy storybook scaffold: one story per state. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Customer } from '@/types/customers';
import { CustomerCard } from './customer-card';

const customer: Customer = {
    id: 1,
    name: 'Marina Silva',
    email: 'marina.silva@example.com',
    company: 'Northwind Logistics',
    status: 'active',
    createdAt: '2026-03-14T10:00:00.000Z',
};

const meta = {
    title: 'Components/CustomerCard',
    component: CustomerCard,
    tags: ['autodocs'],
    argTypes: {
        state: {
            control: 'select',
            options: ['ready', 'empty', 'loading', 'error'],
        },
    },
} satisfies Meta<typeof CustomerCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { customer, state: 'ready' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Marina Silva')).toBeVisible();
        await expect(canvas.getByText('active')).toBeVisible();
    },
};

export const Inactive: Story = {
    args: { customer: { ...customer, status: 'inactive' }, state: 'ready' },
};

export const Empty: Story = {
    args: { customer: null, state: 'empty' },
};

export const Loading: Story = {
    args: { state: 'loading' },
};

export const Error: Story = {
    args: {
        state: 'error',
        errorMessage: 'Could not load customers right now.',
        onRetry: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('alert')).toHaveTextContent(
            'Could not load customers right now.',
        );
        await userEvent.click(canvas.getByRole('button', { name: /retry/i }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};
