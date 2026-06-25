import {useEffect, useState} from 'react';
import {
  getLiveTrainStatus,
  getPnrStatus,
  getSeatAvailability,
  getTrainDetails,
  searchTrains,
  type SeatAvailabilityParams,
  type LiveTrainStatus,
  type PnrStatus,
  type SeatAvailability,
} from '../services/railwayService';
import type {Train} from '../data/trains';

export type RailwayQueryState<T> = {
  data?: T;
  loading: boolean;
  error?: string;
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unable to fetch railway data.';

export function useTrainSearch(from = '', to = '', date = '') {
  const [state, setState] = useState<RailwayQueryState<Train[]>>({
    data: [],
    loading: false,
  });

  useEffect(() => {
    if (!from.trim() || !to.trim() || !date.trim()) {
      setState({data: [], loading: false, error: 'Enter from, to, and date to search trains.'});
      return;
    }

    let active = true;
    setState(current => ({...current, loading: true, error: undefined}));

    searchTrains({from, to, date})
      .then(items => {
        if (active) {
          setState({data: items, loading: false});
        }
      })
      .catch(error => {
        if (active) {
          setState({data: [], loading: false, error: errorMessage(error)});
        }
      });

    return () => {
      active = false;
    };
  }, [date, from, to]);

  return state;
}

export function useTrainDetails(trainId?: string, options: {skipEmpty?: boolean} = {}) {
  const [state, setState] = useState<RailwayQueryState<Train>>({
    loading: false,
  });

  useEffect(() => {
    if (!trainId?.trim()) {
      if (options.skipEmpty) {
        setState({loading: false});
        return;
      }

      setState({loading: false, error: 'Train number or train name is required.'});
      return;
    }

    let active = true;
    setState(current => ({...current, loading: true, error: undefined}));

    getTrainDetails(trainId)
      .then(train => {
        if (active) {
          setState({data: train, loading: false});
        }
      })
      .catch(error => {
        if (active) {
          setState({loading: false, error: errorMessage(error)});
        }
      });

    return () => {
      active = false;
    };
  }, [options.skipEmpty, trainId]);

  return state;
}

export function useLiveTrainStatus(trainId?: string, options: {skipEmpty?: boolean} = {}) {
  const [state, setState] = useState<RailwayQueryState<LiveTrainStatus>>({
    loading: false,
  });

  useEffect(() => {
    if (!trainId?.trim()) {
      if (options.skipEmpty) {
        setState({loading: false});
        return;
      }

      setState({loading: false, error: 'Train number or train name is required.'});
      return;
    }

    let active = true;
    setState(current => ({...current, loading: true, error: undefined}));

    getLiveTrainStatus(trainId)
      .then(status => {
        if (active) {
          setState({data: status, loading: false});
        }
      })
      .catch(error => {
        if (active) {
          setState({loading: false, error: errorMessage(error)});
        }
      });

    return () => {
      active = false;
    };
  }, [options.skipEmpty, trainId]);

  return state;
}

export function usePnrStatus(pnr = '', options: {skipEmpty?: boolean} = {}) {
  const [state, setState] = useState<RailwayQueryState<PnrStatus>>({
    loading: false,
  });

  useEffect(() => {
    if (!pnr.trim()) {
      if (options.skipEmpty) {
        setState({loading: false});
        return;
      }

      setState({loading: false, error: 'Enter a PNR number to check status.'});
      return;
    }

    let active = true;
    setState(current => ({...current, loading: true, error: undefined}));

    getPnrStatus(pnr)
      .then(status => {
        if (active) {
          setState({data: status, loading: false});
        }
      })
      .catch(error => {
        if (active) {
          setState({loading: false, error: errorMessage(error)});
        }
      });

    return () => {
      active = false;
    };
  }, [options.skipEmpty, pnr]);

  return state;
}

export function useSeatAvailability(
  params: SeatAvailabilityParams,
  options: {skipEmpty?: boolean} = {},
) {
  const [state, setState] = useState<RailwayQueryState<SeatAvailability>>({
    loading: false,
  });

  useEffect(() => {
    if (!params.from?.trim() || !params.to?.trim() || !params.date?.trim()) {
      if (options.skipEmpty) {
        setState({loading: false});
        return;
      }

      setState({
        loading: false,
        error: 'Enter from, to, and date to check seat availability.',
      });
      return;
    }

    let active = true;
    setState(current => ({...current, loading: true, error: undefined}));

    getSeatAvailability(params)
      .then(availability => {
        if (active) {
          setState({data: availability, loading: false});
        }
      })
      .catch(error => {
        if (active) {
          setState({loading: false, error: errorMessage(error)});
        }
      });

    return () => {
      active = false;
    };
  }, [
    options.skipEmpty,
    params.date,
    params.from,
    params.quota,
    params.to,
    params.trainId,
    params.travelClass,
  ]);

  return state;
}
