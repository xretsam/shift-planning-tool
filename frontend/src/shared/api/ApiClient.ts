import type {
    RequestAuthenticator,
} from '../../app/authentication/AuthenticationClient';

export interface ApiRequestOptions
    extends RequestInit {

    authenticated?: boolean;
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
            throw await this.createError(response);
        }

        if (response.status === 204) {
            return undefined as T;
        }

        return response.json() as Promise<T>;
    }

    async get<T>(path: string): Promise<T> {
        return this.request<T>(path, {
            method: 'GET',
        });
    }

    async post<TResponse, TRequest>(
        path: string,
        body: TRequest,
    ): Promise<TResponse> {
        return this.request<TResponse>(path, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });
    }

    private async createError(
        response: Response,
    ): Promise<Error> {
        try {
            const body =
                await response.json() as {
                    message?: string;
                    errorCode?: string;
                };

            return new Error(
                body.message ??
                    `API request failed with status ${response.status}`,
            );
        } catch {
            return new Error(
                `API request failed with status ${response.status}`,
            );
        }
    }
}
