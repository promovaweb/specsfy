/** Stories of CustomerForm, created by specsfy storybook scaffold: empty form, edition, errors and submission. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { CustomerForm } from './customer-form';

const meta = {
    title: 'Components/CustomerForm',
    component: CustomerForm,
    tags: ['autodocs'],
    args: {
        data: { name: '', email: '', company: '', status: 'active' },
        submitLabel: 'Create customer',
        onChange: fn(),
        onSubmit: fn(),
    },
} satisfies Meta<typeof CustomerForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(
            canvas.getByRole('button', { name: /create customer/i }),
        );
        await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    },
};

export const Editing: Story = {
    args: {
        data: {
            name: 'Marina Silva',
            email: 'marina.silva@example.com',
            company: 'Northwind Logistics',
            status: 'inactive',
        },
        submitLabel: 'Save changes',
    },
};

export const Error: Story = {
    args: {
        data: {
            name: '',
            email: 'not-an-email',
            company: 'Northwind Logistics',
            status: 'active',
        },
        errors: {
            name: 'The name field is required.',
            email: 'The email field must be a valid email address.',
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByLabelText('Name')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        await expect(
            canvas.getByText('The name field is required.'),
        ).toBeVisible();
    },
};

export const Submitting: Story = {
    args: { processing: true },
};
