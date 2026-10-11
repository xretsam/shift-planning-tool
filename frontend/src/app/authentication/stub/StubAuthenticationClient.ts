import { translate as t } from '../../../shared/i18n/i18n.ts';
import { BaseAuthenticationClient } from '../BaseAuthenticationClient.ts';
import {
    AuthenticationRequiredError,
    type AuthenticationRedirectOptions,
} from '../AuthenticationClient.ts';

export interface StubAuthenticationConfig {
    subject: string;
    email: string;
    username?: string;
}

export class StubAuthenticationClient
extends BaseAuthenticationClient {

    private readonly config: StubAuthenticationConfig;

    private active = false;

    constructor(config: StubAuthenticationConfig) {
        super({
            mode: 'stub',
            authenticated: false,
            identity: null,
        });

        this.config = config;
    }

    protected async initializeClient(): Promise<void> {
        this.active = true;
        this.publishSnapshot();
    }

    async login(
        _options: AuthenticationRedirectOptions = {},
    ): Promise<void> {
        this.active = true;
        this.publishSnapshot();
    }

    async logout(
        _options: AuthenticationRedirectOptions = {},
    ): Promise<void> {
        this.active = false;
        this.publishSnapshot();
    }

    async authorizeRequest(
        headers: Headers,
    ): Promise<void> {
        if (!this.active) {
            throw new AuthenticationRequiredError(
                t("authentication.stubAuthenticationIsDisabled"),
            );
        }

        headers.set(
            'X-Dev-Subject',
            this.config.subject,
        );

        headers.set(
            'X-Dev-Email',
            this.config.email,
        );

        if (this.config.username) {
            headers.set(
                'X-Dev-Username',
                this.config.username,
            );
        }
    }

    protected override expireSession(): void {
        this.active = false;
        this.publishSnapshot();
    }

    private publishSnapshot(): void {
        this.publish({
            mode: 'stub',
            authenticated: this.active,
            identity: this.active
                ? {
                    subject: this.config.subject,
                    email: this.config.email,
                    username: this.config.username,
                }
                : null,
        });
    }
}
