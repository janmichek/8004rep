import { useQuery } from '@tanstack/react-query';
import { fetchNetworks } from '../../../api';

/** One networks cache for every page that decides index vs live. */
export function useNetworksStatus() {
  return useQuery({
    queryKey: ['networks'],
    queryFn: fetchNetworks,
    staleTime: 30_000,
  });
}
