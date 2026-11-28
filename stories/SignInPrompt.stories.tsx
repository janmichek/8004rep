import type { Meta, StoryObj } from '@storybook/react-vite';
import { SignInPrompt } from '../src/shared/ui';

const meta = {
  title: 'Overlays/SignInPrompt',
  component: SignInPrompt,
  args: {
    title: 'Sign in to star Atlas Broker',
    onClose: () => undefined,
  },
} satisfies Meta<typeof SignInPrompt>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomReason: Story = {
  args: {
    title: 'Sign in to follow this reviewer',
    body: 'A wallet is only used to prove which address owns the saved list. No transaction is sent.',
  },
};
