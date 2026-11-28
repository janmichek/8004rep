import type { Meta, StoryObj } from '@storybook/react-vite';
import { SelectMenu } from '../src/shared/ui';

const OPTIONS = [
  { value: 'all', label: 'All networks' },
  { value: 'ethereum', label: 'Ethereum', chainId: 1 },
  { value: 'base', label: 'Base', chainId: 8453 },
  { value: 'arbitrum', label: 'Arbitrum', chainId: 42161 },
  { value: 'optimism', label: 'Optimism', chainId: 10 },
  { value: 'celo', label: 'Celo', chainId: 42220 },
];

const meta = {
  title: 'Controls/SelectMenu',
  component: SelectMenu,
  args: {
    options: OPTIONS,
    label: 'Network',
    value: 'base',
    onChange: () => undefined,
  },
} satisfies Meta<typeof SelectMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Compact: Story = {
  args: { compact: true },
};

export const Placeholder: Story = {
  args: { value: '', placeholder: 'All networks' },
};
