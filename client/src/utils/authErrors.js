/**
 * Formats Axios authentication/registration errors into actionable, sanitized user messages.
 * Distinguishes timeouts (Render cold starts), network failures, DB outages (503),
 * proxy/gateway failures (502/504), duplicate conflicts (409), and validation/auth errors.
 */
export const formatAuthError = (err, context = 'login') => {
  const isRegister = context === 'register';
  const fallbackInvalid = isRegister
    ? 'Registration failed. Please verify your submitted details.'
    : 'Invalid email or password';

  const msgText = String(err?.message || '').toLowerCase();
  if (err?.code === 'ECONNABORTED' || msgText.includes('timeout')) {
    return 'Request timed out while waiting for the EatLays server (the backend may be waking up). Please try again in a few seconds.';
  }

  if (!err?.response) {
    return 'Unable to reach EatLays API server. Verify your network connection and backend service availability.';
  }

  const status = err.response.status;
  const serverMsg =
    typeof err.response?.data?.message === 'string' && err.response.data.message.trim()
      ? err.response.data.message.trim()
      : '';

  if (status === 503) {
    return (
      serverMsg ||
      'Authentication service is temporarily unavailable because the database is unreachable (503). Please try again shortly.'
    );
  }

  if (status === 502 || status === 504) {
    return (
      serverMsg ||
      'EatLays backend gateway is waking up or temporarily unreachable. Please retry in a few seconds.'
    );
  }

  if (status >= 500) {
    return serverMsg || `Server error (${status}) while processing request. Please try again shortly.`;
  }

  if (status === 409) {
    return serverMsg || 'An account with this email or campus identifier already exists.';
  }

  if (status === 401 || status === 403 || status === 400 || status === 422) {
    return serverMsg || fallbackInvalid;
  }

  return serverMsg || fallbackInvalid;
};
