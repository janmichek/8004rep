import type { Meta, StoryObj } from '@storybook/react-vite';
import { ownerScale } from '../src/shared/lib/explorer';
import { OwnerScaleBadge } from '../src/shared/ui';

function mustScale(count: number) {
  const scale = ownerScale(count);

  if (!scale) throw new Error(`No owner scale for ${count}`);

  return scale;
}

const SINGLE = mustScale(1);
const SMALL = mustScale(3);
const PORTFOLIO = mustScale(20);
const MASS = mustScale(60);

const meta = {
  title: 'Badges/OwnerScaleBadge',
  component: OwnerScaleBadge,
  args: { scale: PORTFOLIO },
} satisfies Meta<typeof OwnerScaleBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Portfolio: Story = {};

export const AllBrackets: Story = {
  render: () => (
    <div className="story-row">
      <OwnerScaleBadge scale={SINGLE} />
      <OwnerScaleBadge scale={SMALL} />
      <OwnerScaleBadge scale={PORTFOLIO} />
      <OwnerScaleBadge scale={MASS} />
    </div>
  ),
};

export const WithCount: Story = {
  render: () => (
    <div className="story-row">
      <OwnerScaleBadge scale={SINGLE} count />
      <OwnerScaleBadge scale={SMALL} count />
      <OwnerScaleBadge scale={PORTFOLIO} count />
      <OwnerScaleBadge scale={MASS} count />
    </div>
  ),
};
