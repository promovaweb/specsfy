import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { CustomerCard, type CustomerSummary } from './customer-card';

const sampleCustomer: CustomerSummary = {
  id: 'cus_01',
  name: 'Marina Silva',
  email: 'marina.silva@northwind.example',
  company: 'Northwind Logistics',
  status: 'active',
  plan: 'growth',
  monthlyValueCents: 49900,
};

const meta = {
  title: 'Components/Customers/CustomerCard',
  component: CustomerCard,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['default', 'compact'],
    },
    state: {
      control: 'select',
      options: ['ready', 'empty', 'loading', 'error'],
    },
  },
  args: {
    onSelect: fn(),
    onRetry: fn(),
  },
} satisfies Meta<typeof CustomerCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    customer: sampleCustomer,
    variant: 'default',
    state: 'ready',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Marina Silva')).toBeVisible();
    const viewButton = canvas.getByRole('button', { name: /view customer/i });
    await userEvent.click(viewButton);
    await expect(args.onSelect).toHaveBeenCalledWith('cus_01');
  },
};

export const Compact: Story = {
  args: {
    customer: {
      ...sampleCustomer,
      status: 'pending',
      plan: 'starter',
      monthlyValueCents: 9900,
    },
    variant: 'compact',
    state: 'ready',
  },
};

export const Empty: Story = {
  args: {
    customer: null,
    state: 'empty',
  },
};

export const Loading: Story = {
  args: {
    state: 'loading',
  },
};

export const Error: Story = {
  args: {
    state: 'error',
    errorMessage: 'Failed to load customer billing summary.',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Failed to load customer billing summary.',
    );
    const retryButton = canvas.getByRole('button', { name: /retry/i });
    await userEvent.click(retryButton);
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
};
