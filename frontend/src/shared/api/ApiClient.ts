import { translate as t } from '../i18n/i18n.ts';
import type {
    RequestAuthenticator,
} from '../../app/authentication/AuthenticationClient';

export interface ApiRequestOptions
    extends RequestInit {

    authenticated?: boolean;
}

export class ApiError extends Error {
    readonly status: number;
    readonly errorCode?: string;
    readonly validationErrors: Record<string, string>;

    constructor(message: string, status: number, errorCode?: string, validationErrors: Record<string, string> | null = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errorCode = errorCode;
        this.validationErrors = validationErrors ?? {};
    }
}

export class ApiClient {

    private readonly baseUrl: string;
    private readonly authenticator: RequestAuthenticator;
    constructor(
        baseUrl: string,
        authenticator: RequestAuthenticator,
    ) {
        this.baseUrl = baseUrl;
        this.authenticator = authenticator;
    }

    async request<T>(
        path: string,
        options: ApiRequestOptions = {},
    ): Promise<T> {
        const {
            authenticated = true,
            ...requestInit
        } = options;

        const headers =
            new Headers(requestInit.headers);

        headers.set(
            'Accept',
            'application/json',
        );

        if (authenticated) {
            await this.authenticator
            .authorizeRequest(headers);
        }

        const response = await fetch(
            `${this.baseUrl}${path}`,
            {
                ...requestInit,
                headers,
            },
        );

        if (!response.ok) {
            if (authenticated && response.status === 401 && !requestInit.signal?.aborted) {
                this.authenticator.handleUnauthorized?.(headers);
            }
            throw await this.createError(response);
        }

        if (response.status === 204) {
            return undefined as T;
        }

        return response.json() as Promise<T>;
    }

    async get<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
        return this.request<T>(path, {
            ...options,
            method: 'GET',
        });
    }

    async patch<TResponse = void, TRequest = undefined>(path: string, body?: TRequest, options: ApiRequestOptions = {}): Promise<TResponse> {
        return this.sendJson<TResponse, TRequest>('PATCH', path, body, options);
    }

    async put<TResponse = void, TRequest = undefined>(path: string, body?: TRequest, options: ApiRequestOptions = {}): Promise<TResponse> {
        return this.sendJson<TResponse, TRequest>('PUT', path, body, options);
    }

    private sendJson<TResponse, TRequest>(method: string, path: string, body: TRequest | undefined, options: ApiRequestOptions): Promise<TResponse> {
        const headers = new Headers(options.headers);
        if (body !== undefined) headers.set('Content-Type', 'application/json');
        return this.request<TResponse>(path, {
            ...options,
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    }

    async post<TResponse = void, TRequest = undefined>(
        path: string,
        body?: TRequest,
        options: ApiRequestOptions = {},
    ): Promise<TResponse> {
        return this.sendJson<TResponse, TRequest>('POST', path, body, options);
    }

    async delete<TResponse = void>(path: string, options: ApiRequestOptions = {}): Promise<TResponse> {
        return this.request<TResponse>(path, { ...options, method: 'DELETE' });
    }

    private async createError(
        response: Response,
    ): Promise<Error> {
        try {
            const body =
                await response.json() as {
                    message?: string;
                    errorCode?: string;
                    validationErrors?: Record<string, string> | null;
                };

            return new ApiError(
                body.message ??
                    t("common.apiRequestFailedWithStatusStatus", { status: response.status }),
                response.status, body.errorCode, body.validationErrors,
            );
        } catch {
            return new ApiError(
                t("common.apiRequestFailedWithStatusStatus", { status: response.status }),
                response.status,
            );
        }
    }
}
