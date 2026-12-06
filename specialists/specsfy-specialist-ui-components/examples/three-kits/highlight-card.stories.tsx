/** Stories of HighlightCard: Default, Empty, Loading and Error, the minimum `specsfy gate storybook` asks for. */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { HighlightCard } from './highlight-card';

const meta = {
  title: 'Components/HighlightCard',
  component: HighlightCard,
  tags: ['autodocs'],
  args: { onAction: fn() },
} satisfies Meta<typeof HighlightCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Ship the mockup first',
    description: 'Pages, components and fake data approved before the server exists.',
    actionLabel: 'See the flow',
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /see the flow/i }));
    await expect(args.onAction).toHaveBeenCalledTimes(1);
  },
};

export const Empty: Story = { args: { state: 'empty' } };

export const Loading: Story = { args: { state: 'loading' } };

export const Error: Story = {
  args: { state: 'error', errorMessage: 'Could not load this highlight.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toBeVisible();
  },
};
