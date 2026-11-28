import type { Meta, StoryObj } from '@storybook/react-vite';
import { TableSkeleton } from '../src/shared/ui';

const meta = {
  title: 'Tables/TableSkeleton',
  component: TableSkeleton,
  args: {
    label: 'Loading agents',
    headers: ['Agent', 'ID', 'Chain', 'Services', 'Score', 'Feedback', 'Owner', 'Registered'],
    numeric: ['ID', 'Feedback', 'Registered'],
  },
} satisfies Meta<typeof TableSkeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
