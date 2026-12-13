import axios, {AxiosError, AxiosHeaders} from 'axios';
import config from '../../config';

/**
 * Tokens live in the persisted Redux `profile` slice (like the web, which
 * reads `state.user.accessToken`). The store is injected from store.tsx to
 * avoid a store ⇄ interceptor import cycle.
 */
type TokenStore = {
  getState: () => {
    profile?: { access_token?: string; refresh_token?: string };
  };
  dispatch: (action: { type: string; payload?: unknown }) => unknown;
};
let tokenStore: TokenStore | null = null;

export const injectStore = (store: TokenStore) => {
  tokenStore = store;
};

const getAccessToken = () => tokenStore?.getState().profile?.access_token;
const getRefreshToken = () => tokenStore?.getState().profile?.refresh_token;

const toBearer = (token: string) =>
  token.startsWith('Bearer ') ? token : `Bearer ${token}`;

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  client: 'mobile',
  userType: 'job_seeker',
};

const StatusCode = {
  Unauthorized: 401,
  Forbidden: 403,
  TooManyRequests: 429,
  InternalServerError: 500,
};

/**
 * RN FormData often fails `instanceof FormData`. Axios must recognize multipart bodies.
 */
function isFormDataPayload(data: unknown): boolean {
  if (data == null || typeof data !== 'object') {
    return false;
  }
  try {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      return true;
    }
  } catch {
    // ignore
  }
  const d = data as Record<string, unknown>;
  if (d.constructor && (d.constructor as { name?: string }).name === 'FormData') {
    return true;
  }
  if (typeof d.append === 'function' && typeof d.getParts === 'function') {
    return true;
  }
  if (Array.isArray(d._parts)) {
    return true;
  }
  return false;
}

// Plain axios instance for refresh token - avoids interceptor loop and expired token injection
const axiosRefresh = axios.create({
  baseURL: config.baseUrl,
  headers: {...headers},
  withCredentials: false,
});

let isRefreshing = false;
let subscribers: Array<(accessToken: string) => void> = [];

const onTokenRefreshed = (accessToken: string) => {
  subscribers.forEach(callback => callback(accessToken));
  subscribers = [];
};

const addSubscriber = (callback: (accessToken: string) => void) => {
  subscribers.push(callback);
};

const refreshAccessToken = async (): Promise<string | null> => {
  try {
    const parsedRefreshToken = getRefreshToken();

    if (!parsedRefreshToken) {
      return null;
    }

    // API expects: POST /api/auth/refresh with body { refresh_token: "..." }
    const response = await axiosRefresh.post(
      'api/auth/refresh',
      {refresh_token: parsedRefreshToken},
      {headers},
    );

    if (response?.status === 200) {
      const newAccessToken =
        response?.data?.access_token ||
        response?.headers?.authorization ||
        response?.data?.token;

      const newRefreshToken = response?.data?.refresh_token;

      if (newAccessToken) {
        // Tokens are rotated - store the new refresh_token for next refresh.
        tokenStore?.dispatch({
          type: 'profile/setTokens',
          payload: {
            access_token: newAccessToken,
            refresh_token: newRefreshToken,
          },
        });
        return newAccessToken;
      }
    }
    return null;
  } catch (err) {
    console.log('refresh token error', err);
    return null;
  }
};

const handleSessionExpired = () => {
  console.log('handleSessionExpired');
};

const injectToken = async (config: any) => {
  try {
    const access_token = getAccessToken();
    const isMultipart = isFormDataPayload(config.data);

    const headers = AxiosHeaders.from(config.headers ?? {});

    if (isMultipart) {
      /*
       * Axios 1.x dispatchRequest() forces application/x-www-form-urlencoded on PUT unless
       * Content-Type is already set — and default transforms JSON.stringify FormData when
       * Content-Type is application/json. Both produce the broken {"_parts":...} body on RN.
       * Setting Content-Type to `false` is the axios convention: omit the header so
       * XMLHttpRequest sets multipart/form-data with the correct boundary.
       */
      headers.set('Content-Type', false);
    } else {
      headers.set('Content-Type', 'application/json; charset=utf-8');
    }
    headers.set('client', 'mobile');
    if (access_token) {
      headers.set('Authorization', toBearer(access_token));
    }
    config.headers = headers;

    return config;
  } catch (_error) {
    return config;
  }
};

class Interceptor {
  instance: any = null;

  get axiosInstance() {
    return this.instance != null ? this.instance : this.initInterceptor();
  }
  initInterceptor() {
    const createInstance = axios.create({
      baseURL: config.baseUrl,
      headers,
      withCredentials: false,
    });

    createInstance.interceptors.request.use(injectToken, error =>
      Promise.reject(error),
    );

    createInstance.interceptors.response.use(
      response => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;
        const response = error.response;

        const isUnauthorized =
          response?.status === StatusCode.Unauthorized ||
          (response?.data as any)?.invalid_user;

        if (isUnauthorized && originalRequest && !originalRequest._retry) {
          originalRequest._retry = true;

          if (!isRefreshing) {
            isRefreshing = true;

            try {
              const newAccessToken = await refreshAccessToken();

              if (newAccessToken) {
                isRefreshing = false;
                const authHeader = newAccessToken.startsWith('Bearer ')
                  ? newAccessToken
                  : `Bearer ${newAccessToken}`;
                onTokenRefreshed(authHeader);
                originalRequest.headers.Authorization = authHeader;
                return createInstance(originalRequest);
              } else {
                isRefreshing = false;
                handleSessionExpired();
                return Promise.reject(error);
              }
            } catch (refreshErr) {
              isRefreshing = false;
              handleSessionExpired();
              return Promise.reject(error);
            }
          }

          return new Promise(resolve => {
            addSubscriber((accessToken: string) => {
              const authHeader = accessToken.startsWith('Bearer ')
                ? accessToken
                : `Bearer ${accessToken}`;
              originalRequest.headers.Authorization = authHeader;
              resolve(createInstance(originalRequest));
            });
          });
        }

        return Promise.reject(error);
      },
    );

    this.instance = createInstance;
    return createInstance;
  }

  request(config: any) {
    return this.axiosInstance.request(config);
  }

  get(url: any, config?: any) {
    return this.axiosInstance.get(url, config);
  }

  post(url: any, data?: any, config?: any) {
    return this.axiosInstance.post(url, data, config);
  }

  put(url: any, data?: any, config?: any) {
    return this.axiosInstance.put(url, data, config);
  }

  putFormData(url: any, formData: any, config: any = {}) {
    const formDataConfig = {
      ...config,
      headers: {
        ...config?.headers,
        Accept: 'application/json, text/plain, */*',
        // Do NOT set Content-Type - axios sets multipart/form-data with boundary automatically
      },
      transformRequest: [(data: any, headers: any) => data],
    };
    return this.axiosInstance.put(url, formData, formDataConfig);
  }

  delete(url: any, config: any) {
    return this.axiosInstance.delete(url, config);
  }
}

export const apiInterceptor = new Interceptor();
