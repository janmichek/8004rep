import type { Meta, StoryObj } from '@storybook/react-vite';
import { CHAIN_CATALOG } from '../shared/chains';
import { ChainIcon } from '../src/shared/ui';

const meta = {
  title: 'Marks/ChainIcon',
  component: ChainIcon,
  args: { chainId: 8453, name: 'Base', size: 24 },
} satisfies Meta<typeof ChainIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {};

export const Catalog: Story = {
  render: () => (
    <div className="story-grid">
      {CHAIN_CATALOG.map((chain) => (
        <figure className="story-mark" key={chain.chainId}>
          <ChainIcon chainId={chain.chainId} name={chain.name} size={30} />
          <figcaption>
            {chain.name}
            <small>{chain.chainId}</small>
          </figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const UnknownChain: Story = {
  args: { chainId: 999_999, name: 'Private chain', size: 30 },
};
