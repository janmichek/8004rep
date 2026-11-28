import type { Meta, StoryObj } from '@storybook/react-vite';
import { AddressIdenticon } from '../src/shared/ui';

const ADDRESSES = [
  '0x84ca6e56675ad9322956048af71f6179e0dd0806',
  '0x1704b55f20a64aae50e7bf1cf7a3f4f1c6c8ab88',
  '0x76961fa40066c7904ba54e460dac161b03c256ee',
  '0x1111111111111111111111111111111111111111',
  '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
];

const meta = {
  title: 'Marks/AddressIdenticon',
  component: AddressIdenticon,
  args: { address: ADDRESSES[0] ?? '', size: 28 },
} satisfies Meta<typeof AddressIdenticon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="story-row">
      {[16, 22, 28, 40, 64].map((size) => (
        <AddressIdenticon key={size} address={ADDRESSES[0] ?? ''} size={size} />
      ))}
    </div>
  ),
};

export const Gallery: Story = {
  render: () => (
    <div className="story-row">
      {ADDRESSES.map((address) => (
        <span className="story-address" key={address}>
          <AddressIdenticon address={address} size={36} />
          <code>
            {address.slice(0, 6)}…{address.slice(-4)}
          </code>
        </span>
      ))}
    </div>
  ),
};
