import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Preview } from '@storybook/react-vite';
import '../../src/shared/lib/explorer/classic.css';
import '../../stories/storybook.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity } },
});

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    options: {
      storySort: {
        order: [
          'Brand',
          'Marks',
          'Badges',
          'Tables',
          'Cards',
          'Controls',
          'Actions',
          'Overlays',
          'Docs',
        ],
      },
    },
  },
  decorators: [
    (Story) => (
      <QueryClientProvider client={queryClient}>
        <div className="story-stage">
          <Story />
        </div>
      </QueryClientProvider>
    ),
  ],
};

export default preview;
