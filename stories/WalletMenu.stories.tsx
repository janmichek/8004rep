import type { Meta, StoryObj } from '@storybook/react-vite';
import { WalletMenu } from '../src/shared/ui';

const meta = {
  title: 'Actions/WalletMenu',
  component: WalletMenu,
  args: { activeSlug: 'base' },
} satisfies Meta<typeof WalletMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SignedOut: Story = {};
