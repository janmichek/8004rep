import type { Meta, StoryObj } from '@storybook/react-vite';
import { DocsSectionHead } from '../src/pages/docs/ui/DocsSectionHead';

const meta = {
  title: 'Docs/SectionHead',
  component: DocsSectionHead,
  args: {
    id: 'how',
    title: 'How it works',
    intro:
      'Three passes turn raw registry rows into a number you can defend: collect, classify, then show every step.',
  },
} satisfies Meta<typeof DocsSectionHead>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongNumber: Story = {
  args: { id: 'sources', title: 'Sources', intro: undefined },
};
