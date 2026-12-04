/**
 * Formats Axios authentication/registration errors into actionable, sanitized user messages.
 * Distinguishes timeouts (Render cold starts), network failures, DB outages (503),
 * proxy/gateway failures (502/504), duplicate conflicts (409), and validation/auth errors.
 */
export const classifyAuthError = (err, context = 'login') => {
  const isRegister = context === 'register';
  const fallbackInvalid = isRegister
    ? 'Unable to complete registration with the submitted details.'
    : 'Invalid email or password';

  const msgText = String(err?.message || '').toLowerCase();
  if (err?.code === 'ECONNABORTED' || msgText.includes('timeout')) {
    return {
      category: 'timeout',
      status: null,
      field: null,
      errors: [],
      message:
        'Request timed out while waiting for the EatLays server (the backend may be waking up). Please try again in a few seconds.',
    };
  }

  if (!err?.response) {
    return {
      category: 'database',
      status: null,
      field: null,
      errors: [],
      message:
        'Unable to reach EatLays API server. Verify your network connection and backend service availability.',
    };
  }

  const status = err.response.status;
  const data = err.response.data || {};
  const field = typeof data.field === 'string' && data.field.trim() ? data.field.trim() : null;
  const errors = Array.isArray(data.errors)
    ? data.errors.filter((e) => typeof e === 'string' && e.trim())
    : [];
  const serverMsg =
    typeof data.message === 'string' && data.message.trim()
      ? data.message.trim()
      : '';

  if (
    status === 503 ||
    data.errorCode === 'DB_UNAVAILABLE' ||
    data.errorCode === 'DB_WRITE_DENIED' ||
    data.errorCode === 'DB_CLUSTER_UNAVAILABLE'
  ) {
    return {
      category: 'database',
      status,
      field,
      errors,
      message:
        serverMsg ||
        'Authentication service is temporarily unavailable because the database is unreachable (503). Please try again shortly.',
    };
  }

  if (status === 502 || status === 504) {
    return {
      category: 'database',
      status,
      field,
      errors,
      message:
        serverMsg ||
        'EatLays backend gateway is waking up or temporarily unreachable. Please retry in a few seconds.',
    };
  }

  if (status >= 500) {
    return {
      category: 'server',
      status,
      field,
      errors,
      message:
        serverMsg || `Server error (${status}) while processing request. Please try again shortly.`,
    };
  }

  if (status === 409) {
    return {
      category: 'duplicate',
      status,
      field,
      errors,
      message: serverMsg || 'An account with this email or campus identifier already exists.',
    };
  }

  if (status === 401 || status === 403 || status === 400 || status === 422) {
    return {
      category: 'validation',
      status,
      field,
      errors,
      message: errors[0] || serverMsg || fallbackInvalid,
    };
  }

  return {
    category: 'validation',
    status,
    field,
    errors,
    message: serverMsg || fallbackInvalid,
  };
};

export const formatAuthError = (err, context = 'login') => classifyAuthError(err, context).message;
