export const normalizeErrorResponse = (error: any) => {
  // console.log('error ==> 2', error?.response?.data);
  let errorMessage: string =
    Array.isArray(error?.response?.data?.errors) &&
    error?.response?.data?.errors?.length > 0
      ? error?.response?.data?.errors[0]
      : error?.response?.data?.error
      ? error?.response?.data?.error
      : error?.response?.data?.errors
      ? error?.response?.data?.errors
      : 'Something went wrong';
  return { message: errorMessage, status: error?.response?.status };
};

export const isSuccess = (response: any): boolean => {
  if (response?.status === 200 || response?.status === 201) {
    return true;
  }
  return false;
};
