import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgentAvatar } from '../src/shared/ui';

const meta = {
  title: 'Marks/AgentAvatar',
  component: AgentAvatar,
  args: { label: 'Atlas Broker', seed: '8453:1231529' },
} satisfies Meta<typeof AgentAvatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Generated: Story = {};

export const Large: Story = {
  args: { large: true },
};

export const WithImage: Story = {
  args: {
    image: 'https://api.dicebear.com/9.x/bottts/svg?seed=Atlas',
  },
};

export const Loading: Story = {
  args: { pending: true },
};
