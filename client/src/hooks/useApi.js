import { useCallback, useEffect, useState } from 'react';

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
 * Returns loading, data, error and a reload function.
 */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  useEffect(() => {
    let active = true;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    Promise.resolve()
      .then(run)
      .then((data) => {
        if (active) {
          setState({ loading: false, data: data, error: null });
        }
      })
      .catch((error) => {
        if (active) {
          setState({ loading: false, data: null, error: apiMessage(error) });
        }
      });

    return () => {
      active = false;
    };
  }, [run]);

  return { ...state, reload: run, setState: setState };
}
