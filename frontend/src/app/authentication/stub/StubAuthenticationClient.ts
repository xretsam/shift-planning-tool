import { translate as t } from '../../../shared/i18n/i18n.ts';
import { BaseAuthenticationClient } from '../BaseAuthenticationClient.ts';
import {
    AuthenticationRequiredError,
    type AuthenticationRedirectOptions,
    type DevelopmentAccountSelection,
} from '../AuthenticationClient.ts';
import { rememberedDevelopmentAccount, persistDevelopmentAccount, type DevelopmentAccount, type DevelopmentAccountStorage } from './developmentAccounts.ts';

export interface StubAuthenticationConfig {
    subject: string;
    email: string;
    username?: string;
}

export class StubAuthenticationClient
extends BaseAuthenticationClient {

    private config: StubAuthenticationConfig;
    readonly developmentAccounts?: DevelopmentAccountSelection;

    private active = false;

    constructor(config: StubAuthenticationConfig, selection?: { accounts: readonly DevelopmentAccount[]; storage?: DevelopmentAccountStorage }) {
        super({
            mode: 'stub',
            authenticated: false,
            identity: null,
        });

        this.config = config;
        if (selection) {
            if (!selection.accounts.length || new Set(selection.accounts.map(account => account.subject)).size !== selection.accounts.length) {
                throw new Error('developmentAccounts.invalidChoices');
            }
            this.config = rememberedDevelopmentAccount(selection.accounts, selection.storage);
            const selectedSubject = () => this.config.subject;
            this.developmentAccounts = {
                accounts: selection.accounts,
                get selectedSubject() { return selectedSubject(); },
                selectAccount: subject => {
                    const account = selection.accounts.find(choice => choice.subject === subject);
                    if (!account) throw new Error('developmentAccounts.unknownAccount');
                    persistDevelopmentAccount(account.subject, selection.storage);
                    this.config = account;
                    this.active = true;
                    this.publishSnapshot();
                },
            };
        }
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

    override handleUnauthorized(headers: Headers): void {
        if (headers.get('X-Dev-Subject') === this.config.subject) this.expireSession();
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
