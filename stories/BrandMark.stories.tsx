import type { Meta, StoryObj } from '@storybook/react-vite';
import { BrandMark } from '../src/shared/ui';

const meta = {
  title: 'Brand/BrandMark',
  component: BrandMark,
  args: { size: 48 },
} satisfies Meta<typeof BrandMark>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="story-row story-row-end">
      {[20, 28, 40, 64, 96].map((size) => (
        <BrandMark key={size} size={size} />
      ))}
    </div>
  ),
};

export const Lockup: Story = {
  render: () => (
    <div className="story-lockup">
      <BrandMark size={36} />
      <span className="brand-word">
        8004<span>rep</span>
      </span>
    </div>
  ),
};
