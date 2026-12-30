import { useCallback, useEffect, useRef, useState } from 'react';

// Try to show a nice error message from the API response.
export const apiMessage = (error) => {
  if (error && error.response && error.response.data) {
    if (error.response.data.message) {
      return error.response.data.message;
    }
    if (Array.isArray(error.response.data.errors) && error.response.data.errors[0]) {
      return error.response.data.errors[0].msg;
    }
  }
  if (error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
};

/**
 * Load data when the component opens or when deps change.
 * Returns loading, data (the Axios response), error and a reload function that refetches and updates state.
 */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const mountedRef = useRef(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reload = useCallback(() => {
    if (mountedRef.current) {
      setState((prev) => ({ ...prev, loading: true, error: null }));
    }

    return Promise.resolve()
      .then(run)
      .then((data) => {
        if (mountedRef.current) {
          setState({ loading: false, data, error: null });
        }
        return data;
      })
      .catch((error) => {
        if (mountedRef.current) {
          setState({ loading: false, data: null, error: apiMessage(error) });
        }
        return null;
      });
  }, [run]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload, setState };
}
