import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatTiles, type Tile } from '../src/shared/ui';

const TILES: Tile[] = [
  {
    label: 'Filtered score',
    value: '82.4',
    hint: 'ratings only · high confidence',
    tone: 'main',
    meter: { kind: 'gauge', value: 82.4, band: [74, 90] },
  },
  {
    label: 'Unique wallets',
    value: '14',
    hint: 'one vote each',
    tone: 'good',
    meter: { kind: 'steps', filled: 5, total: 6 },
  },
  {
    label: 'Top wallet',
    value: '18%',
    hint: 'of capped weight',
    tone: 'warn',
    meter: { kind: 'severity', level: 2, max: 4 },
  },
  {
    label: 'Cost to fake',
    value: '20',
    hint: 'fresh wallets',
    tone: 'quiet',
  },
];

const meta = {
  title: 'Cards/StatTiles',
  component: StatTiles,
  args: { tiles: TILES },
} satisfies Meta<typeof StatTiles>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    tiles: TILES.map((tile) => ({ ...tile, loading: true })),
  },
};
