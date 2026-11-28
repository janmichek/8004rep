import type { Meta, StoryObj } from '@storybook/react-vite';
import { StarButton } from '../src/shared/ui';

const meta = {
  title: 'Actions/StarButton',
  component: StarButton,
  args: {
    kind: 'agent',
    chainId: 8453,
    id: '1231529',
    label: 'Ililozjo',
    variant: 'icon',
  },
} satisfies Meta<typeof StarButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Icon: Story = {};

export const Label: Story = {
  args: { variant: 'label' },
};

export const SignedOutPrompt: Story = {
  render: (args) => (
    <div className="story-note">
      <p>
        Stars are gated by a wallet. Click the control to open the sign-in prompt used everywhere in
        the app.
      </p>
      <StarButton {...args} />
    </div>
  ),
};
