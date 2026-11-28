import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination } from '../src/shared/ui';

const meta = {
  title: 'Tables/Pagination',
  component: Pagination,
  args: {
    page: 6,
    hasMore: true,
    total: 2_219_652,
    pageSize: 25,
    onPage: () => undefined,
    pageSizeOptions: [10, 25, 50, 100],
    onPageSize: () => undefined,
  },
} satisfies Meta<typeof Pagination>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MiddlePage: Story = {};

export const FirstPage: Story = {
  args: { page: 0 },
};

export const LastPage: Story = {
  args: { page: 88_785 },
};

export const SinglePage: Story = {
  args: { page: 0, hasMore: false, total: 17 },
};

export const UnknownTotal: Story = {
  args: { page: 2, total: undefined },
};

export const Loading: Story = {
  args: { loading: true },
};
