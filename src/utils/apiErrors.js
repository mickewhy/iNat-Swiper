export const getApiErrorMessage = (error) => {
    const responseData = error?.response?.data;
    const messages = responseData?.errors || responseData?.error;
    if (Array.isArray(messages)) return messages.join(', ');
    if (typeof messages === 'string') return messages;
    return error?.message || 'The request could not be completed.';
};
