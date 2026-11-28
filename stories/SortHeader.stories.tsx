import type { Meta, StoryObj } from '@storybook/react-vite';
import { SortHeader } from '../src/shared/ui';

const meta = {
  title: 'Tables/SortHeader',
  component: SortHeader,
  args: {
    label: 'Score',
    numeric: true,
    active: 'desc',
    onSort: () => undefined,
  },
} satisfies Meta<typeof SortHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SortedDescending: Story = {};

export const SortedAscending: Story = {
  args: { active: 'asc' },
};

export const Sortable: Story = {
  args: { active: null, label: 'Feedback' },
};

export const ActiveColumnRow: Story = {
  render: () => (
    <table>
      <thead>
        <tr>
          <th>Agent</th>
          <SortHeader label="Score" numeric active="desc" onSort={() => undefined} />
          <SortHeader label="Feedback" numeric active={null} onSort={() => undefined} />
        </tr>
      </thead>
    </table>
  ),
};
